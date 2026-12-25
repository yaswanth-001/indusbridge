package in.indusbridge;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// A visitor plays every part inside their own demo session.
final class DemoRoles {
    static void require(String actual, String expected) {
        if (!expected.equals(actual))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Switch to the required demo role.");
    }

    static String manager(String kind) {
        return switch(kind) {
            case "stock" -> "inventory";
            case "equipment" -> "equipment";
            case "reuse" -> "recycling";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown market.");
        };
    }
}
