package in.indusbridge;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

interface Requests extends JpaRepository<RequestItem,Long> {
    List<RequestItem> findByWorkspaceOrderByIdDesc(String workspace);
}
