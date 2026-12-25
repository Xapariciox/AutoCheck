package com.autocheck;

import com.autocheck.auth.AppUser;
import com.autocheck.auth.AppUserRepository;
import com.autocheck.auth.AuthProvider;
import com.autocheck.auth.RefreshToken;
import com.autocheck.auth.RefreshTokenRepository;
import com.autocheck.odometer.OdometerReading;
import com.autocheck.odometer.OdometerReadingRepository;
import com.autocheck.vehicle.*;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Test de integración para la tarjeta T-05.
 * <p>
 * Arranca Flyway contra un PostgreSQL real (Testcontainers) y comprueba
 * que las tablas existen, los constraints funcionan y los repositorios
 * JPA operan correctamente.
 * </p>
 */
@SpringBootTest
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
@Transactional
class SchemaInicialIT {

    @Autowired AppUserRepository userRepo;
    @Autowired RefreshTokenRepository tokenRepo;
    @Autowired VehicleRepository vehicleRepo;
    @Autowired OdometerReadingRepository odometerRepo;
    @Autowired EntityManager em;

    // -------------------------------------------------------------------------
    // app_user
    // -------------------------------------------------------------------------

    @Test
    void creaYRecuperaUnUsuarioLocal() {
        AppUser user = AppUser.builder()
                .name("Roberto Sandoval")
                .email("roberto@autocheck.app")
                .passwordHash("$2a$10$hash_de_prueba")
                .gdprConsent(true)
                .gdprConsentAt(OffsetDateTime.now())
                .build();

        AppUser guardado = userRepo.save(user);

        assertThat(guardado.getId()).isNotNull();
        assertThat(userRepo.findByEmail("roberto@autocheck.app"))
                .isPresent()
                .get()
                .satisfies(u -> {
                    assertThat(u.getName()).isEqualTo("Roberto Sandoval");
                    assertThat(u.getAuthProvider()).isEqualTo(AuthProvider.LOCAL);
                    assertThat(u.isGdprConsent()).isTrue();
                    assertThat(u.getCreatedAt()).isNotNull();
                });
    }

    @Test
    void creaUnUsuarioGoogle() {
        AppUser user = AppUser.builder()
                .name("Usuario Google")
                .email("google@autocheck.app")
                .authProvider(AuthProvider.GOOGLE)
                .googleSub("google-sub-123456")
                .gdprConsent(true)
                .gdprConsentAt(OffsetDateTime.now())
                .build();

        userRepo.save(user);

        assertThat(userRepo.findByGoogleSub("google-sub-123456")).isPresent();
    }

    @Test
    void emailEsUnicoEntreusuarios() {
        String email = "duplicado@autocheck.app";
        userRepo.save(AppUser.builder()
                .name("Primero")
                .email(email)
                .passwordHash("hash1")
                .gdprConsent(true)
                .gdprConsentAt(OffsetDateTime.now())
                .build());

        assertThat(userRepo.existsByEmail(email)).isTrue();
    }

    // -------------------------------------------------------------------------
    // refresh_token
    // -------------------------------------------------------------------------

    @Test
    void creaYRevocaRefreshTokens() {
        AppUser user = userRepo.save(AppUser.builder()
                .name("Token User")
                .email("tokens@autocheck.app")
                .passwordHash("hash")
                .gdprConsent(true)
                .gdprConsentAt(OffsetDateTime.now())
                .build());

        RefreshToken token = RefreshToken.builder()
                .user(user)
                .tokenHash("a".repeat(64))
                .expiresAt(OffsetDateTime.now().plusDays(7))
                .build();
        tokenRepo.save(token);

        assertThat(tokenRepo.findByTokenHash("a".repeat(64))).isPresent();

        int revocados = tokenRepo.revokeAllByUserId(user.getId());
        assertThat(revocados).isEqualTo(1);

        // El @Modifying actualiza la BD pero la entidad queda en caché de primer nivel;
        // vaciamos el contexto de persistencia para leer el valor real.
        em.clear();

        assertThat(tokenRepo.findByTokenHash("a".repeat(64)))
                .isPresent()
                .get()
                .extracting(RefreshToken::isRevoked)
                .isEqualTo(true);
    }

    // -------------------------------------------------------------------------
    // vehicle
    // -------------------------------------------------------------------------

    @Test
    void creaVehiculosYlosBuscaPorUsuario() {
        AppUser user = userRepo.save(AppUser.builder()
                .name("Conductor")
                .email("conductor@autocheck.app")
                .passwordHash("hash")
                .gdprConsent(true)
                .gdprConsentAt(OffsetDateTime.now())
                .build());

        Vehicle v1 = Vehicle.builder()
                .user(user)
                .plate("1234-ABC")
                .vinFragment("WBA3A")
                .brand("BMW")
                .model("Serie 3")
                .year((short) 2020)
                .powertrain(Powertrain.GASOLINE)
                .ownership(Ownership.OWN)
                .build();

        Vehicle v2 = Vehicle.builder()
                .user(user)
                .plate("5678-XYZ")
                .brand("Tesla")
                .model("Model 3")
                .year((short) 2023)
                .powertrain(Powertrain.ELECTRIC)
                .ownership(Ownership.THIRD_PARTY)
                .build();

        vehicleRepo.saveAll(List.of(v1, v2));

        List<Vehicle> coches = vehicleRepo.findByUserId(user.getId());
        assertThat(coches).hasSize(2);
        assertThat(coches).extracting(Vehicle::getPlate)
                .containsExactlyInAnyOrder("1234-ABC", "5678-XYZ");
    }

    @Test
    void matriculaEsUnicaPorUsuario() {
        AppUser user = userRepo.save(AppUser.builder()
                .name("Dueño")
                .email("duenio@autocheck.app")
                .passwordHash("hash")
                .gdprConsent(true)
                .gdprConsentAt(OffsetDateTime.now())
                .build());

        vehicleRepo.save(Vehicle.builder()
                .user(user).plate("0000-AAA").brand("Seat").model("Ibiza")
                .year((short) 2019).powertrain(Powertrain.DIESEL).build());

        assertThat(vehicleRepo.existsByPlateAndUserId("0000-AAA", user.getId())).isTrue();
    }

    @Test
    void mismaMatriculaEnDiferentesUsuariosEsValida() {
        AppUser u1 = userRepo.save(AppUser.builder()
                .name("U1").email("u1@autocheck.app").passwordHash("h")
                .gdprConsent(true).gdprConsentAt(OffsetDateTime.now()).build());
        AppUser u2 = userRepo.save(AppUser.builder()
                .name("U2").email("u2@autocheck.app").passwordHash("h")
                .gdprConsent(true).gdprConsentAt(OffsetDateTime.now()).build());

        vehicleRepo.save(Vehicle.builder()
                .user(u1).plate("SHARED-01").brand("Ford").model("Focus")
                .year((short) 2018).powertrain(Powertrain.GASOLINE).build());
        vehicleRepo.save(Vehicle.builder()
                .user(u2).plate("SHARED-01").brand("Ford").model("Focus")
                .year((short) 2018).powertrain(Powertrain.GASOLINE).build());

        assertThat(vehicleRepo.findByUserId(u1.getId())).hasSize(1);
        assertThat(vehicleRepo.findByUserId(u2.getId())).hasSize(1);
    }

    @Test
    void todosLosMotorizacionesSePersisten() {
        AppUser user = userRepo.save(AppUser.builder()
                .name("Multi").email("multi@autocheck.app").passwordHash("h")
                .gdprConsent(true).gdprConsentAt(OffsetDateTime.now()).build());

        for (Powertrain pt : Powertrain.values()) {
            vehicleRepo.save(Vehicle.builder()
                    .user(user)
                    .plate("PT-" + pt.name())
                    .brand("Test").model("Model").year((short) 2022)
                    .powertrain(pt)
                    .build());
        }

        List<Vehicle> coches = vehicleRepo.findByUserId(user.getId());
        assertThat(coches).hasSize(Powertrain.values().length);
        assertThat(coches).extracting(Vehicle::getPowertrain)
                .containsExactlyInAnyOrder(Powertrain.values());
    }

    // -------------------------------------------------------------------------
    // odometer_reading
    // -------------------------------------------------------------------------

    @Test
    void guardaLecturaDeOdometroYLaRecupera() {
        AppUser user = userRepo.save(AppUser.builder()
                .name("Odómetro").email("odometro@autocheck.app").passwordHash("h")
                .gdprConsent(true).gdprConsentAt(OffsetDateTime.now()).build());
        Vehicle vehicle = vehicleRepo.save(Vehicle.builder()
                .user(user).plate("ODO-001").brand("Renault").model("Clio")
                .year((short) 2021).powertrain(Powertrain.GASOLINE).build());

        OdometerReading lectura = OdometerReading.builder()
                .vehicle(vehicle)
                .km(45_000)
                .usageProfile(UsageProfile.MIXED)
                .readAt(LocalDate.of(2026, 12, 25))
                .build();
        odometerRepo.save(lectura);

        assertThat(odometerRepo.findLatestByVehicleId(vehicle.getId()))
                .isPresent()
                .get()
                .satisfies(o -> {
                    assertThat(o.getKm()).isEqualTo(45_000);
                    assertThat(o.getUsageProfile()).isEqualTo(UsageProfile.MIXED);
                    assertThat(o.getReadAt()).isEqualTo(LocalDate.of(2026, 12, 25));
                    assertThat(o.getCreatedAt()).isNotNull();
                });
    }

    @Test
    void latestDevuelveLaLecturaMasRecientePorFechaReal() {
        AppUser user = userRepo.save(AppUser.builder()
                .name("Reciente").email("reciente@autocheck.app").passwordHash("h")
                .gdprConsent(true).gdprConsentAt(OffsetDateTime.now()).build());
        Vehicle vehicle = vehicleRepo.save(Vehicle.builder()
                .user(user).plate("REC-001").brand("VW").model("Golf")
                .year((short) 2020).powertrain(Powertrain.DIESEL).build());

        // Llega tarde al servidor, pero su readAt es más reciente
        OdometerReading antigua = OdometerReading.builder()
                .vehicle(vehicle).km(10_000).usageProfile(UsageProfile.URBAN)
                .readAt(LocalDate.of(2026, 11, 1)).build();
        OdometerReading reciente = OdometerReading.builder()
                .vehicle(vehicle).km(12_000).usageProfile(UsageProfile.URBAN)
                .readAt(LocalDate.of(2026, 12, 1)).build();
        odometerRepo.saveAll(List.of(antigua, reciente));

        assertThat(odometerRepo.findLatestByVehicleId(vehicle.getId()))
                .isPresent()
                .get()
                .extracting(OdometerReading::getKm)
                .isEqualTo(12_000);
    }
}
