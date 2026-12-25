package com.dungeonrush.room;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.SQLException;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Component
final class RoomStore implements AutoCloseable {
    record Save(Room room, JsonNode view, JsonNode game, DigitalTable.Save digital, Arena.Save arena) {}
    record Version(long version, Save save) {}
    private final ObjectMapper mapper;
    private final HikariDataSource pool;
    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    RoomStore(ObjectMapper mapper, @Value("${DATABASE_URL:}") String url,
              @Value("${ROOM_SAVE_KEY:}") String secret,
              @Value("${ROOM_STORE_REQUIRED:false}") boolean required) throws Exception {
        this.mapper = mapper;
        if (url.isBlank() && !required) {
            pool = null;
            key = null;
            return;
        }
        if (url.isBlank() || secret.length()<32) throw new IllegalStateException("Configure DATABASE_URL e ROOM_SAVE_KEY");
        key = new SecretKeySpec(MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8)), "AES");
        URI uri = URI.create(url);
        String[] user = uri.getUserInfo().split(":",2);
        boolean local = "127.0.0.1".equals(uri.getHost()) || "localhost".equals(uri.getHost());
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl("jdbc:postgresql://" + uri.getHost() + ":" + (uri.getPort()<0 ? 5432 : uri.getPort()) +
                uri.getRawPath() + "?prepareThreshold=0&socketTimeout=15&connectTimeout=10" +
                (local ? "" : "&sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory"));
        config.setUsername(user[0]);
        config.setPassword(user[1]);
        config.setMaximumPoolSize(3);
        config.setMinimumIdle(0);
        config.setIdleTimeout(60000);
        config.setConnectionTimeout(20000);
        pool = new HikariDataSource(config);
        try (var c=pool.getConnection(); var sql=c.createStatement()) {
            sql.execute("""
                CREATE TABLE IF NOT EXISTS dungeon_rush_rooms (
                  code varchar(6) PRIMARY KEY, version bigint NOT NULL,
                  payload bytea NOT NULL, saved_at timestamptz NOT NULL DEFAULT now()
                )
                """);
        }
    }

    boolean enabled() { return pool != null; }
    private Cipher cipher(int mode, String code, byte[] nonce) throws Exception {
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(mode,key,new GCMParameterSpec(128,nonce));
        cipher.updateAAD(code.getBytes(StandardCharsets.US_ASCII));
        return cipher;
    }

    Version load(String code) {
        if (!enabled()) return null;
        try (var c=pool.getConnection(); var sql=c.prepareStatement(
                "SELECT payload,version FROM dungeon_rush_rooms WHERE code=?")) {
            sql.setString(1,code);
            try (var rs=sql.executeQuery()) {
                if(!rs.next()) return null;
                byte[] data=rs.getBytes(1);
                byte[] plain=cipher(Cipher.DECRYPT_MODE, code, Arrays.copyOf(data,12)).doFinal(data,12,data.length-12);
                return new Version(rs.getLong(2),mapper.readValue(plain,Save.class));
            }
        } catch (Exception failure) { throw unavailable(failure); }
    }

    void write(Save state, long version) {
        String code=state.room().code();
        String query=version==0 ?
            "INSERT INTO dungeon_rush_rooms(payload,code,version) VALUES(?,?,1)" :
            "UPDATE dungeon_rush_rooms SET payload=?,saved_at=now(),version=version+1 WHERE code=? AND version=?";
        try (var c=pool.getConnection(); var sql=c.prepareStatement(query)) {
            byte[] nonce=new byte[12];
            random.nextBytes(nonce);
            byte[] encrypted=cipher(Cipher.ENCRYPT_MODE,code,nonce).doFinal(mapper.writeValueAsBytes(state));
            byte[] data=Arrays.copyOf(nonce,nonce.length+encrypted.length);
            System.arraycopy(encrypted,0,data,nonce.length,encrypted.length);
            sql.setBytes(1,data);
            sql.setString(2,code);
            if(version>0)sql.setLong(3,version);
            if(sql.executeUpdate()!=1)throw new SQLException("Sala atualizada em outra instância");
        } catch (Exception failure) { throw unavailable(failure); }
    }

    private ResponseStatusException unavailable(Exception failure) {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Falha ao persistir a sala",failure);
    }
    @Override public void close() { if(pool!=null) pool.close(); }
}
