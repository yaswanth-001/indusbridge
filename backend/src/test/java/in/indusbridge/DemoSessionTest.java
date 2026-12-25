package in.indusbridge;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest @AutoConfigureMockMvc
@org.springframework.test.context.TestExecutionListeners(org.springframework.test.context.support.DependencyInjectionTestExecutionListener.class)
class DemoSessionTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    final String path="/api/demo/session";
    MockHttpSession session=new MockHttpSession();

    String token() throws Exception {
        return mapper.readTree(mvc.perform(get(path).session(session)).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString()).get("token").asText();
    }
    @Test void anonymousAndInvalidAccess() throws Exception {
        for(String url:new String[]{"/api/demo","/api/demo/exchanges"})
            mvc.perform(get(url).session(session).header("X-Demo-Role","admin")).andExpect(status().isUnauthorized());
        for(String user:new String[]{"buyer","unknown"})
            mvc.perform(post(path).session(session).header("X-CSRF-TOKEN",token()).contentType("application/json")
                .content(mapper.writeValueAsBytes(Map.of("username",user,"password","wrong"))))
                .andExpect(status().isUnauthorized());
        mvc.perform(post(path).session(session).contentType("application/json").content("{}")).andExpect(status().isForbidden());
    }
    @Test void loginAndLogout() throws Exception {
        for(String user:DemoSession.ACCOUNTS){
            String old=session.getId();
            mvc.perform(post(path).session(session).header("X-CSRF-TOKEN",token()).contentType("application/json")
                .content(mapper.writeValueAsBytes(Map.of("username",user,"password","Bridge@2026"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value(user));
            assertNotEquals(old,session.getId());
            mvc.perform(get("/api/demo").session(session)).andExpect(status().isOk());
            Object key=session.getAttribute("key");
            var result=mvc.perform(post(path).session(session).header("X-CSRF-TOKEN",token())
                .contentType("application/json").content(mapper.writeValueAsBytes(Map.of("logout",true))))
                .andExpect(status().isOk()).andReturn();
            assertTrue(session.isInvalid());
            session=(MockHttpSession)result.getRequest().getSession();
            assertEquals(key,session.getAttribute("key"));
            mvc.perform(get("/api/demo").session(session)).andExpect(status().isUnauthorized());
        }
    }
}
