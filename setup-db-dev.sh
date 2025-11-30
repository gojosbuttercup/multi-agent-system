#!/bin/bash

# Make sure PostgreSQL is running
echo "Setting up database..."

cd backend
source venv/bin/activate

# Run Alembic migrations
echo "Running database migrations..."
alembic upgrade head

echo "✅ Database setup complete!"
