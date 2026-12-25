package in.indusbridge;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
class RequestItem {
    @Id @GeneratedValue public Long id;
    @Version long version;
    String workspace;
    public String title, material, process;
    public int quantity, days, stage, winner=-1;
    @ElementCollection @OrderColumn(name="position_no")
    public List<Offer> bids=new ArrayList<>();
    protected RequestItem(){}
    RequestItem(String key,String title,String material,String process,int quantity,int days){
        this.workspace=key; this.title=title; this.material=material; this.process=process; this.quantity=quantity; this.days=days;
    }
}
