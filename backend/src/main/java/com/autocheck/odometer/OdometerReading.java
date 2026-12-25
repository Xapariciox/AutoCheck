package com.autocheck.odometer;

import com.autocheck.vehicle.UsageProfile;
import com.autocheck.vehicle.Vehicle;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.type.PostgreSQLEnumJdbcType;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Lectura del odómetro.
 * <p>
 * {@code readAt} es la fecha en que se tomó la lectura en el mundo real;
 * puede llegar tarde al servidor si el móvil estaba sin conexión [P].
 * {@code createdAt} es cuando el servidor la recibió.
 * </p>
 */
@Entity
@Table(name = "odometer_reading")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OdometerReading {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id", nullable = false)
    private Vehicle vehicle;

    @Column(nullable = false)
    private int km;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "usage_profile", nullable = false, length = 10)
    private UsageProfile usageProfile;

    /** Fecha real de la lectura (formato DATE, sin hora). */
    @Column(name = "read_at", nullable = false)
    private LocalDate readAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();
}
