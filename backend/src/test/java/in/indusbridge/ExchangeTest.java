package in.indusbridge;

import com.fasterxml.jackson.databind.*;
import java.time.*;
import java.util.*;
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
class ExchangeTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    final String path="/api/demo/exchanges";
    MockHttpSession session=new MockHttpSession();
    String token;
    long id;
    String market;

    void select(String kind,boolean approved)throws Exception {
        market=kind;
        session.setAttribute("actor","buyer");
        var data=json.readTree(mvc.perform(get(path).session(session)).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString());
        token=data.get("token").asText();
        for(var row:data.get("items"))if(row.get("kind").asText().equals(kind)&&row.get("approved").asBoolean()==approved){
            id=row.get("id").asLong();return;
        }
        fail("Missing fixture");
    }
    JsonNode send(String type,int expected,Map<String,Object> inputs)throws Exception {
        var body=new HashMap<>(inputs);
        body.put("id",id);body.put("type",type);
        boolean manager=type.equals("publish")||type.equals("advance")&&(market.equals("equipment")||inputs.getOrDefault("step",0).equals(0));
        String role=manager?Map.of("equipment","equipment","stock","inventory","reuse","recycling").get(market):"buyer";
        session.setAttribute("actor",role);
        var result=mvc.perform(post(path).session(session).header("X-CSRF-TOKEN",token)
            .contentType("application/json").content(json.writeValueAsBytes(body)))
            .andExpect(status().is(expected)).andReturn().getResponse();
        var rows=json.readTree(result.getContentAsString());
        if(expected!=200 || type.equals("publish"))return rows;
        for(var row:rows)if(row.get("id").asLong()==id)return row;
        throw new AssertionError();
    }
    @Test void ownerCannotReserve()throws Exception {
        select("equipment",true);
        session.setAttribute("actor","equipment");
        mvc.perform(post(path).session(session).header("X-CSRF-TOKEN",token).header("X-Demo-Role","buyer")
            .contentType("application/json").content(json.writeValueAsBytes(Map.of("type","reserve","id",id))))
            .andExpect(status().isForbidden());
    }
    @Test void stock()throws Exception {
        select("stock",true);
        assertEquals(2300,send("reserve",200,Map.of("quantity",100)).get("quantity").asInt());
        send("reserve",400,Map.of("quantity",2301));
        assertEquals(2400,send("cancel",200,Map.of()).get("quantity").asInt());
        send("cancel",400,Map.of());
        send("reserve",200,Map.of("quantity",2400));
        send("advance",200,Map.of("index",1));
        send("advance",400,Map.of("index",1));
        send("advance",200,Map.of("index",1,"step",1));
    }
    @Test void booking()throws Exception{
        select("equipment",true);
        var day=LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3);
        var deal=send("reserve",200,Map.of("starts",day,"ends",day.plusDays(2))).get("deals").get(0);
        assertEquals(19500,deal.get("total").asInt());
        send("reserve",400,Map.of("starts",day.plusDays(2),"ends",day.plusDays(4)));
        send("reserve",200,Map.of("starts",day.plusDays(3),"ends",day.plusDays(4)));
        send("advance",200,Map.of());
        send("advance",200,Map.of("step",1));
        send("advance",400,Map.of("step",2));
        send("advance",200,Map.of("step",2,"note","No damage"));
    }
    @Test void review()throws Exception{
        select("reuse",false);
        send("reserve",400,Map.of("quantity",1));
        var first=send("publish",200,Map.of("kind","reuse","title","Unknown","location","Pune",
            "details","Unverified","quantity",50,"price",5)).get(0);
        assertFalse(first.get("approved").asBoolean());
        id=first.get("id").asLong();
        send("reserve",400,Map.of("quantity",10));
        select("reuse",true);
        send("reserve",200,Map.of("quantity",1));
        send("advance",200,Map.of());
        send("advance",200,Map.of("step",1));
    }
}
