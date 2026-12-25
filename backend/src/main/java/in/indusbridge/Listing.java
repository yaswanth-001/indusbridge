package in.indusbridge;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Listing {
    @Id @GeneratedValue public Long id;
    @Version long revision;
    String workspace;
    public String kind, title, location, details, owner;
    public int quantity, price, deposit;
    public boolean approved;
    @ElementCollection @OrderColumn(name="deal_position")
    public List<Deal> deals = new ArrayList<>();

    protected Listing() {}

    Listing(String key,String kind,String title,String location,String details,String owner,
            int quantity,int price,int deposit,boolean approved) {
        this.workspace=key;
        this.kind=kind;
        this.title=title;
        this.location=location;
        this.details=details;
        this.owner=owner;
        this.quantity=quantity;
        this.price=price;
        this.deposit=deposit;
        this.approved=approved;
    }

    @Embeddable
    public static class Deal {
        public int units, step;
        public LocalDate starts, ends;
        public boolean cancelled;
        public String note;
        public long total;
    }
}
