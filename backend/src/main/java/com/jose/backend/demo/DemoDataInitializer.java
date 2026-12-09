package com.jose.backend.demo;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.event.ContextRefreshedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "app.demo", name = "enabled", havingValue = "true")
class DemoDataInitializer {

    private final DemoDataService demoData;

    DemoDataInitializer(DemoDataService demoData) {
        this.demoData = demoData;
    }

    // Published before the web server starts: no request can see a half-built demo
    @EventListener(ContextRefreshedEvent.class)
    void seed() {
        demoData.prepare();
    }
}
