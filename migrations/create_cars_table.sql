CREATE TABLE IF NOT EXISTS cars (
    id SERIAL PRIMARY KEY,
    make VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    year INT NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    mileage INT NOT NULL,
    description TEXT,
    seller_name VARCHAR(100) NOT NULL,
    seller_contact VARCHAR(200) NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
