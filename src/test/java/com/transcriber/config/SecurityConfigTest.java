package com.transcriber.config;

import com.transcriber.security.JwtAuthenticationFilter;
import com.transcriber.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = TestController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = {
        "app.jwt.secret=dhw9weV3mpn6aGFL7ocRel8IijbsvBX8SLLKlLPDFnq",
        "app.jwt.access-token-expiration=900000",
        "app.jwt.refresh-token-expiration=2592000000"
})
class SecurityConfigTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private ClientRegistrationRepository clientRegistrationRepository;

    @Test
    void shouldAllowPublicEndpointsWithoutAuthentication() throws Exception {
        mockMvc.perform(get("/api/tasks/public"))
                .andExpect(status().isOk());
    }

    @Test
    void shouldBlockProtectedEndpointsWithoutToken() throws Exception {
        mockMvc.perform(get("/api/user/profile"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "test@example.com")
    void shouldAllowProtectedEndpointsWithAuthentication() throws Exception {
        mockMvc.perform(get("/api/user/profile"))
                .andExpect(status().isOk());
    }
}