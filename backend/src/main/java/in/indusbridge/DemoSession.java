package in.indusbridge;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/demo/session")
class DemoSession {
    // Public sample accounts. Each browser session has its own fictional workspace.
    static final Set<String> ACCOUNTS = Set.of("buyer","supplier","inventory","equipment","recycling","admin");
    record Credentials(String username, String password, boolean logout) {}

    static String role(HttpSession session) {
        if (session.getAttribute("actor") instanceof String actor && ACCOUNTS.contains(actor)) return actor;
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    @GetMapping Map<String,String> challenge(CsrfToken csrf) {
        return Map.of("token",csrf.getToken());
    }

    @PostMapping Map<String,String> authenticate(@RequestBody Credentials input, HttpServletRequest request) {
        HttpSession session=request.getSession();
        if (input.logout()) {
            Object workspace=session.getAttribute("key");
            session.invalidate();
            if (workspace!=null) request.getSession(true).setAttribute("key",workspace);
            return Map.of("role","");
        }
        String user=input.username();
        if (user==null || !ACCOUNTS.contains(user) || !"Bridge@2026".equals(input.password()))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        request.changeSessionId();
        session.setAttribute("actor",user);
        return Map.of("role",user);
    }
}
