package com.dungeonrush;

import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class RoomControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void permitsLanFrontendPreflight() throws Exception {
        mockMvc.perform(options("/rooms").header("Origin", "http://192.168.100.219:3000")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://192.168.100.219:3000"));
    }

    @Test
    void createsRoomWithMasterAccess() throws Exception {
        mockMvc.perform(post("/rooms"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roomCode", matchesPattern("[A-Z2-9]{6}")))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("MASTER"));
    }

    @Test
    void allowsViewerToJoinExistingRoom() throws Exception {
        MvcResult created = mockMvc.perform(post("/rooms")).andReturn();
        String body = created.getResponse().getContentAsString();
        String code = body.replaceAll(".*\\\"roomCode\\\":\\\"([A-Z2-9]{6})\\\".*", "$1");

        mockMvc.perform(post("/rooms/" + code + "/join"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roomCode").value(code))
                .andExpect(jsonPath("$.role").value("VIEWER"));
    }

    @Test
    void returnsNotFoundForUnknownRoom() throws Exception {
        mockMvc.perform(get("/rooms/AAAAAA"))
                .andExpect(status().isNotFound());
    }
}
