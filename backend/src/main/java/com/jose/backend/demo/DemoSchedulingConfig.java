package com.jose.backend.demo;

import java.time.LocalTime;
import java.time.ZoneId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.SchedulingConfigurer;
import org.springframework.scheduling.config.ScheduledTaskRegistrar;
import org.springframework.scheduling.support.CronTrigger;

@Configuration
@EnableScheduling
@ConditionalOnProperty(prefix = "app.demo", name = "enabled", havingValue = "true")
class DemoSchedulingConfig implements SchedulingConfigurer {

    private static final Logger log = LoggerFactory.getLogger(DemoSchedulingConfig.class);

    private final DemoProperties properties;
    private final DemoDataService demoData;

    DemoSchedulingConfig(DemoProperties properties, DemoDataService demoData) {
        this.properties = properties;
        this.demoData = demoData;
    }

    @Override
    public void configureTasks(ScheduledTaskRegistrar registrar) {
        LocalTime time = properties.resetAt();
        // second minute hour day month weekday: every day at the chosen time
        String cron = "0 %d %d * * *".formatted(time.getMinute(), time.getHour());
        CronTrigger trigger = new CronTrigger(cron, ZoneId.of(properties.zone()));

        registrar.addTriggerTask(
                () -> {
                    try {
                        demoData.reset();
                    } catch (RuntimeException e) {
                        // A failed reset must not stop the next ones
                        log.error("Could not reset the demo data", e);
                    }
                },
                trigger);
    }
}
