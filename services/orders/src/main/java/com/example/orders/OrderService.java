package com.example.orders;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import java.time.Instant;
import java.util.Deque;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;
import org.springframework.stereotype.Service;

/** In-memory store (newest first, capped) - the point of this demo is delivery + monitoring, not persistence. */
@Service
public class OrderService {

    private static final int MAX_ORDERS = 50;

    private final Deque<Order> orders = new ConcurrentLinkedDeque<>();
    private final Counter created;

    public OrderService(MeterRegistry registry) {
        // Business metrics: exported as orders_created_total and orders_stored.
        this.created = Counter.builder("orders.created")
                .description("Orders created since startup")
                .register(registry);
        Gauge.builder("orders.stored", orders, Deque::size)
                .description("Orders currently held in memory")
                .register(registry);
    }

    public Order create(OrderRequest request) {
        Order order = new Order(
                UUID.randomUUID().toString().substring(0, 8),
                request.item(),
                request.quantity(),
                Instant.now());
        orders.addFirst(order);
        while (orders.size() > MAX_ORDERS) {
            orders.pollLast();
        }
        created.increment();
        return order;
    }

    public List<Order> list() {
        return List.copyOf(orders);
    }
}
