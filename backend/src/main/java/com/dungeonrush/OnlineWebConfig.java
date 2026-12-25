package com.dungeonrush;

import java.util.List;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@Profile("online")
public class OnlineWebConfig implements WebMvcConfigurer {
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        for (String dir : List.of("art", "assets")) {
            registry.addResourceHandler("/" + dir + "/**")
                    .addResourceLocations("classpath:/static/" + dir + "/")
                    .setCacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic());
        }
        registry.addResourceHandler("/_next/static/**")
                .addResourceLocations("classpath:/static/_next/static/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        for (String path : List.of("/room", "/manual", "/cards", "/new-game", "/new-game/heroes",
                "/new-game/room", "/new-game/battle")) {
            registry.addViewController(path + "/").setViewName("forward:" + path + "/index.html");
            registry.addRedirectViewController(path, path + "/").setKeepQueryParams(true);
        }
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            private final ConcurrentHashMap<String, AtomicInteger> attempts = new ConcurrentHashMap<>();
            private long minute;

            private synchronized boolean allowed(String address) {
                long now = System.currentTimeMillis() / 60000;
                if (now != minute) {
                    attempts.clear();
                    minute = now;
                }
                return attempts.computeIfAbsent(address, key -> new AtomicInteger()).incrementAndGet() <= 60;
            }

            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                response.setHeader("Cache-Control", "no-store");
                if (!"POST".equals(request.getMethod())) {
                    response.setStatus(404);
                    return false;
                }
                if (allowed(request.getRemoteAddr())) return true;
                response.setStatus(429);
                response.setHeader("Retry-After", "60");
                return false;
            }
        }).addPathPatterns("/rooms", "/rooms/**");
    }
}
