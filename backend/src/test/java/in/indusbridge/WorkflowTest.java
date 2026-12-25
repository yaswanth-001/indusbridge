package in.indusbridge;
import com.fasterxml.jackson.databind.*;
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
class WorkflowTest {
 @Autowired MockMvc mvc;
 @Autowired ObjectMapper mapper;
 MockHttpSession session=new MockHttpSession();
 String token;
 @Test void buyerCannotReset()throws Exception{
  var csrf=load(session).get("token").asText();
  mvc.perform(post("/api/demo").session(session).header("X-CSRF-TOKEN",csrf).header("X-Demo-Role","admin")
    .contentType("application/json").content("{\"type\":\"reset\"}")).andExpect(status().isForbidden());
 }
 JsonNode load(MockHttpSession s)throws Exception{
  s.setAttribute("actor","buyer");
  return mapper.readTree(mvc.perform(get("/api/demo").session(s)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
 }
 JsonNode act(long id,String type,int index,int statusCode)throws Exception{
  return send(id,type,index,520,statusCode);
 }
 JsonNode send(long id,String type,int index,int price,int statusCode)throws Exception{
  String role=switch(type){
   case "reset" -> "admin";
   case "accept","decline","bid" -> "supplier";
   case "advance" -> index==4?"buyer":"supplier";
   default -> "buyer";
  };
  session.setAttribute("actor",role);
  var req=post("/api/demo").session(session).header("X-CSRF-TOKEN",token).contentType("application/json")
   .content("{\"id\":"+id+",\"type\":\""+type+"\",\"price\":"+price+",\"index\":"+index+"}");
  return mapper.readTree(mvc.perform(req).andExpect(status().is(statusCode)).andReturn().getResponse().getContentAsString());
 }
 @Test void liveApp() throws Exception {
  mvc.perform(get("/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ok"));
  mvc.perform(get("/index.html")).andExpect(status().isOk())
     .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("data-static"))));
  mvc.perform(get("/app.js")).andExpect(status().isOk());
  mvc.perform(get("/app.css")).andExpect(status().isOk());
 }
 @Test void workflow() throws Exception{
  mvc.perform(get("/demo/")).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
  mvc.perform(get("/index.html")).andExpect(status().isOk());
  var a=load(session);
  token=a.get("token").asText();
  var id=a.get("items").get(0).get("id").asLong();
  long other=load(new MockHttpSession()).get("items").get(0).get("id").asLong();
  act(other,"award",0,404);
  act(id,"award",1,200);
  act(id,"award",0,400);
  for(int i=1;i<5;i++)assertEquals(i+1,act(id,"advance",i,200).get(0).get("stage").asInt());
  assertEquals(0,act(id,"reset",0,200).get(0).get("stage").asInt());
 }

 @Test void negotiation() throws Exception {
  var data=load(session);
  token=data.get("token").asText();
  long id=data.get("items").get(0).get("id").asLong();
  send(id,"counter",0,490,400);
  send(id,"counter",0,440,200);
  send(id,"counter",0,430,400);
  send(id,"award",1,520,400);
  send(id,"accept",0,430,400);
  var result=send(id,"accept",0,440,200);
  assertEquals(440,result.get(0).get("bids").get(0).get("price").asInt());
  send(id,"award",0,485,400);
  send(id,"award",0,440,200);
  send(id,"counter",1,430,400);
 }
 @Test void declineKeepsOriginalQuote() throws Exception {
  var data=load(session);
  token=data.get("token").asText();
  long id=data.get("items").get(0).get("id").asLong();
  send(id,"counter",1,410,200);
  send(id,"decline",1,410,200);
  send(id,"accept",1,410,400);
  send(id,"award",1,520,200);
 }
 @Test void noTokenCannotWrite() throws Exception {
  mvc.perform(post("/api/demo").contentType("application/json").content("{\"type\":\"reset\"}"))
     .andExpect(status().isForbidden());
 }
}
