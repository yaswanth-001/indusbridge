package in.indusbridge;

import jakarta.servlet.http.HttpSession;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/demo/exchanges")
@Transactional
class ExchangeApi {
    private final Listings repo;
    ExchangeApi(Listings repo){ this.repo=repo; }

    record Command(String type,String kind,long id,String title,String location,String details,
                   int quantity,int price,int deposit,LocalDate starts,LocalDate ends,
                   int index,int step,String note) {}

    static void require(boolean ok,String reason){
        if(!ok) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,reason);
    }

    @ExceptionHandler(ResponseStatusException.class)
    org.springframework.http.ResponseEntity<Map<String,String>> error(ResponseStatusException ex){
        return org.springframework.http.ResponseEntity.status(ex.getStatusCode()).body(Map.of("message",java.util.Objects.toString(ex.getReason(),"Request rejected.")));
    }

    @ExceptionHandler(org.springframework.dao.OptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> conflict(){return Map.of("message","Listing changed. Refresh before trying again.");}

    private List<Listing> read(String key){
        var rows=repo.findByWorkspaceOrderByIdDesc(key);
        if(rows.isEmpty()){
            repo.save(new Listing(key,"stock","Aluminium sheet","Pune","6061-T6, 3 mm, unused","Vertex Precision",900,245,0,true));
            repo.save(new Listing(key,"stock","Cold rolled steel","Chennai","CR4, 2 mm, dry storage","Delta Toolworks",2400,68,0,true));
            repo.save(new Listing(key,"equipment","Electric forklift","Hyderabad","2.5 tonne capacity, inspected","Axis Engineering",1,2800,8000,true));
            repo.save(new Listing(key,"equipment","CNC milling centre","Pune","3 axes, 800 mm travel, on site","Vertex Precision",1,6500,20000,true));
            repo.save(new Listing(key,"reuse","Unclassified residues","Chennai","Composition and handling documents missing","Delta Toolworks",500,0,0,false));
            repo.save(new Listing(key,"reuse","Clean cardboard offcuts","Pune","Dry corrugated board, segregated, baled","Vertex Precision",650,9,0,true));
            rows=repo.findByWorkspaceOrderByIdDesc(key);
        }
        rows.forEach(row->row.deals.size());
        return rows;
    }

    @GetMapping Map<String,Object> load(HttpSession session,CsrfToken csrf){
        return Map.of("items",read(DemoApi.key(session)),"token",csrf.getToken());
    }

    @PostMapping List<Listing> update(@RequestBody Command c,HttpSession session){
        String role=DemoSession.role(session);
        String key=DemoApi.key(session);
        var rows=read(key);
        if("publish".equals(c.type())){
            require(Set.of("stock","equipment","reuse").contains(Objects.toString(c.kind(),""))
                && DemoApi.valid(c.title()) && DemoApi.valid(c.location()) && DemoApi.valid(c.details()),
                "Enter a title, location and specifications.");
            require(c.quantity()>0 && c.quantity()<=1000000 && c.price()>0 && c.price()<=10000000
                && c.deposit()>=0 && c.deposit()<=10000000,"Check quantity, rate and deposit.");
            DemoRoles.require(role,DemoRoles.manager(c.kind()));
            boolean rental=c.kind().equals("equipment");
            repo.save(new Listing(key,c.kind(),c.title(),c.location(),c.details(),"Nova Motors",
                rental?1:c.quantity(),c.price(),rental?c.deposit():0,!c.kind().equals("reuse")));
            return read(key);
        }
        Listing row=rows.stream().filter(l->l.id==c.id()).findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Unknown listing."));
        boolean managed="advance".equals(c.type()) && ("equipment".equals(row.kind)||c.step()==0);
        DemoRoles.require(role,managed?DemoRoles.manager(row.kind):"buyer");
        require(row.approved,"Material review is required.");
        boolean rental=row.kind.equals("equipment");
        if("reserve".equals(c.type())){
            var deal=new Listing.Deal();
            if(rental){
                LocalDate today=LocalDate.now(ZoneId.of("Asia/Kolkata"));
                require(c.starts()!=null && c.ends()!=null && !c.starts().isBefore(today)
                    && !c.ends().isBefore(c.starts()) && c.ends().isBefore(today.plusYears(2)),"Check rental dates.");
                for(var other:row.deals){
                    require(other.cancelled || c.ends().isBefore(other.starts) || c.starts().isAfter(other.ends),
                        "Those dates overlap another booking.");
                }
                deal.starts=c.starts();
                deal.ends=c.ends();
                deal.units=(int)ChronoUnit.DAYS.between(c.starts(),c.ends())+1;
            } else {
                require(c.quantity()>0 && c.quantity()<=row.quantity,"Quantity exceeds available stock.");
                deal.units=c.quantity();
                row.quantity-=deal.units;
            }
            deal.total=(long)deal.units*row.price;
            row.deals.add(deal);
        } else {
            require(c.index()>=0 && c.index()<row.deals.size(),"Unknown transaction.");
            var deal=row.deals.get(c.index());
            require(!deal.cancelled && deal.step==c.step(),"Transaction already changed.");
            if("cancel".equals(c.type())){
                require(deal.step==0,"Only new reservations can be cancelled.");
                deal.cancelled=true;
                if(!rental)row.quantity+=deal.units;
            } else {
                require("advance".equals(c.type()) && deal.step<(rental?3:2),"Invalid step.");
                if(rental && deal.step==2){
                    require(DemoApi.valid(c.note()),"Enter a return inspection note.");
                    deal.note=c.note();
                }
                deal.step++;
            }
        }
        return rows;
    }
}
