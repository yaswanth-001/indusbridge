package in.indusbridge;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface Listings extends JpaRepository<Listing,Long> {
    List<Listing> findByWorkspaceOrderByIdDesc(String workspace);
}
