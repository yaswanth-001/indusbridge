package in.indusbridge;

import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/demo")
@Transactional
class DemoApi {
    private final Requests db;
    DemoApi(Requests db){this.db=db;}
    static String key(HttpSession s){
        DemoSession.role(s);
        if(s.getAttribute("key")==null) s.setAttribute("key",UUID.randomUUID().toString());
        return (String)s.getAttribute("key");
    }
    private List<RequestItem> items(String key){
        var rows=db.findByWorkspaceOrderByIdDesc(key);
        if(rows.isEmpty()){
            db.save(new RequestItem(key,"Drive shaft","EN8 steel","Turning",80,21));
            var b=new RequestItem(key,"Bearing sleeve","Bronze","Turning",320,18);
            b.bids.add(new Offer("Delta Toolworks",290,12)); db.save(b);
            var a=new RequestItem(key,"Flanged coupling","SS 304","CNC machining",500,30);
            a.bids.add(new Offer("Vertex Precision",485,18));
            a.bids.add(new Offer("Delta Toolworks",520,12));
            a.bids.add(new Offer("Axis Engineering",465,24)); db.save(a);
            rows=db.findByWorkspaceOrderByIdDesc(key);
        }
        rows.forEach(r->r.bids.size());
        return rows;
    }
    @GetMapping Map<String,Object> load(HttpSession session,CsrfToken csrf){
        return Map.of("items",items(key(session)),"token",csrf.getToken());
    }
    @ExceptionHandler(org.springframework.dao.OptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void staleRequest(){}

    static void check(boolean ok){ if(!ok)throw new ResponseStatusException(HttpStatus.BAD_REQUEST); }
    static boolean valid(String s){return s!=null && !s.isBlank() && s.length()<=80;}
    @PostMapping List<RequestItem> act(@RequestBody Action a,HttpSession s){
        String role=DemoSession.role(s);
        DemoRoles.require(role,switch(java.util.Objects.toString(a.type(),"")){
            case "reset" -> "admin";
            case "bid","accept","decline" -> "supplier";
            case "advance" -> a.index()==4?"buyer":"supplier";
            default -> "buyer";
        });
        String key=key(s);
        var rows=items(key);
        if("reset".equals(a.type())) db.deleteAll(rows);
        else if("create".equals(a.type())){
            check(valid(a.title())&&valid(a.material())&&valid(a.process())&&a.quantity()>0&&a.quantity()<=1000000&&a.days()>0&&a.days()<=365);
            db.save(new RequestItem(key,a.title(),a.material(),a.process(),a.quantity(),a.days()));
        } else {
            var r=rows.stream().filter(i->i.id==a.id()).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
            switch(a.type()){
                case "bid" -> {
                    check(r.stage==0&&a.price()>0&&a.price()<=10000000&&a.days()>0&&a.days()<=r.days&&r.bids.stream().noneMatch(b->b.company.equals("Forge Works")));
                    r.bids.add(new Offer("Forge Works",a.price(),a.days()));
                }
                case "counter", "accept", "decline" -> {
                    check(r.stage==0 && a.index()>=0 && a.index()<r.bids.size());
                    var bid=r.bids.get(a.index());
                    if("counter".equals(a.type())){
                        check(bid.counter==0 && a.price()>0 && a.price()<bid.price);
                        bid.counter=a.price();
                        bid.response="pending";
                    } else {
                        check("pending".equals(bid.response) && a.price()==bid.counter);
                        bid.previousPrice=bid.price;
                        if("accept".equals(a.type())) bid.price=bid.counter;
                        bid.response="accept".equals(a.type())?"accepted":"declined";
                    }
                }
                case "award" -> {
                    check(r.stage==0&&a.index()>=0&&a.index()<r.bids.size());
                    check(r.bids.stream().noneMatch(b -> "pending".equals(b.response)));
                    check(a.price()==r.bids.get(a.index()).price);
                    r.winner=a.index(); r.stage=1;
                }
                case "advance" -> {check(r.stage>=1&&r.stage<5&&a.index()==r.stage);r.stage++;}
                default -> check(false);
            }
        }
        return items(key);
    }
}
