package in.indusbridge;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@SpringBootApplication(exclude=org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class)
@Controller
public class Bridge {
    public static void main(String[] args) {
        if (java.util.Arrays.asList(args).contains("--spring.profiles.active=desktop")) {
            System.setProperty("server.port", Integer.toString(DesktopPreview.availablePort()));
        }
        SpringApplication.run(Bridge.class,args);
    }

    @Bean SecurityFilterChain security(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(r -> r.requestMatchers("/", "/demo", "/demo/", "/index.html", "/app.js", "/app.css", "/api/demo/**", "/health", "/error").permitAll().anyRequest().denyAll()).build();
    }
    @GetMapping("/health")
    @org.springframework.web.bind.annotation.ResponseBody
    java.util.Map<String,String> health(){
        return java.util.Map.of("status", "ok");
    }

    @GetMapping({"/demo","/demo/"}) String demo(){ return "forward:/index.html"; }
}

