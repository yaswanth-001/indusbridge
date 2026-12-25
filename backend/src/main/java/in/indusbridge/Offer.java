package in.indusbridge;

import jakarta.persistence.Embeddable;

@Embeddable
class Offer {
    public String company;
    public int price,days,counter,previousPrice;
    public String response="";
    protected Offer(){}
    Offer(String name,int price,int days){company=name;this.price=price;this.days=days;}
}
