-- =============================================================================
-- V20261025_1000  Schema inicial
-- Tablas: app_user, refresh_token, vehicle, odometer_reading
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tipos enumerados (PostgreSQL native enums)
-- ---------------------------------------------------------------------------

CREATE TYPE powertrain AS ENUM ('GASOLINE', 'DIESEL', 'HYBRID', 'ELECTRIC');
CREATE TYPE usage_profile AS ENUM ('URBAN', 'MIXED', 'INTENSIVE');
CREATE TYPE ownership AS ENUM ('OWN', 'THIRD_PARTY');
CREATE TYPE auth_provider AS ENUM ('LOCAL', 'GOOGLE');

-- ---------------------------------------------------------------------------
-- app_user
-- ---------------------------------------------------------------------------

CREATE TABLE app_user (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255),                    -- NULL para OAuth
    auth_provider   auth_provider NOT NULL DEFAULT 'LOCAL',
    google_sub      VARCHAR(255),                    -- ID de Google; NULL si LOCAL
    gdpr_consent    BOOLEAN     NOT NULL DEFAULT FALSE,
    gdpr_consent_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_app_user_email        UNIQUE (email),
    CONSTRAINT uq_app_user_google_sub   UNIQUE (google_sub),
    CONSTRAINT chk_local_has_password   CHECK (
        auth_provider <> 'LOCAL' OR password_hash IS NOT NULL
    ),
    CONSTRAINT chk_google_has_sub       CHECK (
        auth_provider <> 'GOOGLE' OR google_sub IS NOT NULL
    )
);

-- ---------------------------------------------------------------------------
-- refresh_token
-- ---------------------------------------------------------------------------

CREATE TABLE refresh_token (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    token_hash  VARCHAR(64) NOT NULL,   -- SHA-256 hex del token; nunca el token en claro
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked     BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_refresh_token_hash UNIQUE (token_hash)
);

CREATE INDEX idx_refresh_token_user_id ON refresh_token(user_id);

-- ---------------------------------------------------------------------------
-- vehicle
-- ---------------------------------------------------------------------------

CREATE TABLE vehicle (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID            NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    plate           VARCHAR(20)     NOT NULL,
    vin_fragment    VARCHAR(5),              -- solo los 5 primeros caracteres [L]
    brand           VARCHAR(100)    NOT NULL,
    model           VARCHAR(100)    NOT NULL,
    year            SMALLINT        NOT NULL,
    powertrain      powertrain      NOT NULL,
    ownership       ownership       NOT NULL DEFAULT 'OWN',
    purchase_date   DATE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),

    -- La matrícula es única por usuario, no en todo el sistema [L]
    CONSTRAINT uq_vehicle_plate_user UNIQUE (plate, user_id),

    CONSTRAINT chk_vehicle_year  CHECK (year >= 1900 AND year <= 2100),
    CONSTRAINT chk_vin_fragment  CHECK (
        vin_fragment IS NULL OR (
            length(vin_fragment) = 5
            AND vin_fragment ~ '^[A-HJ-NPR-Z0-9]{5}$'  -- sin I, O ni Q [L]
        )
    )
);

CREATE INDEX idx_vehicle_user_id ON vehicle(user_id);

-- ---------------------------------------------------------------------------
-- odometer_reading
-- ---------------------------------------------------------------------------

CREATE TABLE odometer_reading (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id      UUID        NOT NULL REFERENCES vehicle(id) ON DELETE CASCADE,
    km              INTEGER     NOT NULL,
    usage_profile   usage_profile NOT NULL,
    read_at         DATE        NOT NULL,   -- fecha de la lectura (puede llegar tarde) [P]
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_odometer_km_positive CHECK (km >= 0)
);

CREATE INDEX idx_odometer_vehicle_id ON odometer_reading(vehicle_id);
