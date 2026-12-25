package in.indusbridge;

import java.io.IOException;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext;
import org.springframework.context.ApplicationListener;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("desktop")
class DesktopPreview implements ApplicationListener<ApplicationReadyEvent> {
    static int availablePort() {
        try (var socket = new ServerSocket(8091, 1, InetAddress.getByName("127.0.0.1"))) {
            return socket.getLocalPort();
        } catch (IOException occupied) {
            return 0;
        }
    }

    private static void check(String url, String expected) throws IOException {
        var connection = (HttpURLConnection) URI.create(url).toURL().openConnection(Proxy.NO_PROXY);
        connection.setConnectTimeout(4000);
        connection.setReadTimeout(8000);
        connection.setInstanceFollowRedirects(false);
        try (var stream = connection.getInputStream()) {
            if (connection.getResponseCode()!=200 ||
                !new String(stream.readAllBytes(), StandardCharsets.UTF_8).contains(expected))
                throw new IOException("Unexpected response from " + url);
        } finally { connection.disconnect(); }
    }

    @Override public void onApplicationEvent(ApplicationReadyEvent event) {
        var context = (ServletWebServerApplicationContext) event.getApplicationContext();
        String url = "http://127.0.0.1:" + context.getWebServer().getPort() + "/";
        try {
            check(url + "health", "ok");
            check(url, "/app.js");
            check(url + "app.js", "Sign in to IndusBridge");
            check(url + "api/demo/session", "token");
        } catch (IOException ex) {
            System.err.println("Startup check failed at " + url + " " + ex.getMessage());
            System.err.println("Open IndusBridge-Preview.html for the offline demo.");
            return;
        }
        System.out.printf("%n    INDUSBRIDGE IS READY%n%n    %s%n%n    Keep this window open. Press Ctrl+C to stop and clear demo data.%n", url);
        if (!"true".equalsIgnoreCase(System.getenv("INDUSBRIDGE_OPEN_CHROME"))) return;
        for (String folder : new String[]{"ProgramFiles","ProgramFiles(x86)","LOCALAPPDATA"}) {
            String base=System.getenv(folder);
            if (base==null) continue;
            Path chrome=Path.of(base,"Google","Chrome","Application","chrome.exe");
            if (!Files.isRegularFile(chrome)) continue;
            try {
                new ProcessBuilder(chrome.toString(),"--incognito",url).start();
                return;
            } catch (IOException ignored) { /* Try the next installed location. */ }
        }
        System.out.println("Open the address above in a private browser window.");
    }
}
