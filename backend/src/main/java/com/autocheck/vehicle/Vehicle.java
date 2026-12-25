package com.autocheck.vehicle;

import com.autocheck.auth.AppUser;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.type.PostgreSQLEnumJdbcType;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Vehículo dado de alta por un usuario.
 * <p>
 * Solo llegan los 5 primeros caracteres del bastidor ({@code vinFragment}).
 * El VIN completo se queda en el móvil [L].
 * La matrícula es única por usuario, no en todo el sistema [L].
 * </p>
 */
@Entity
@Table(
    name = "vehicle",
    uniqueConstraints = @UniqueConstraint(
        name = "uq_vehicle_plate_user",
        columnNames = {"plate", "user_id"}
    )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(nullable = false, length = 20)
    private String plate;

    /** Primeros 5 caracteres del VIN (sin I, O ni Q). Puede ser nulo si el usuario no lo sabe. */
    @Column(name = "vin_fragment", length = 5)
    private String vinFragment;

    @Column(nullable = false, length = 100)
    private String brand;

    @Column(nullable = false, length = 100)
    private String model;

    @Column(nullable = false)
    private short year;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(nullable = false, length = 10)
    private Powertrain powertrain;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(nullable = false, length = 15)
    @Builder.Default
    private Ownership ownership = Ownership.OWN;

    @Column(name = "purchase_date")
    private LocalDate purchaseDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private OffsetDateTime updatedAt = OffsetDateTime.now();

    @PreUpdate
    void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }
}
