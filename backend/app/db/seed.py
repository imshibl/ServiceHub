from datetime import date, time, timedelta
from decimal import Decimal

from app.db.models.booking import Booking, BookingStatus
from app.db.models.service import Service
from app.db.models.user import User, UserRole
from app.db.session import SessionLocal
from app.core.security import hash_password


def seed_demo_data() -> None:
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            customer = User(
                name="Demo Customer",
                email="customer@servicehub.demo",
                password_hash=hash_password("Customer123!"),
                role=UserRole.CUSTOMER,
                is_active=True,
            )
            admin = User(
                name="Demo Administrator",
                email="admin@servicehub.demo",
                password_hash=hash_password("Admin123!"),
                role=UserRole.ADMIN,
                is_active=True,
            )
            db.add_all([customer, admin])
            db.flush()

            services = [
                Service(name="Home Cleaning", description="A complete professional cleaning for homes and apartments.", price=Decimal("89.00"), duration_minutes=120, is_active=True),
                Service(name="Air Conditioner Service", description="Inspection and maintenance for home air conditioning systems.", price=Decimal("129.00"), duration_minutes=90, is_active=True),
                Service(name="Electrical Repair", description="Safe diagnosis and repair of common household electrical issues.", price=Decimal("79.00"), duration_minutes=60, is_active=True),
                Service(name="Plumbing Repair", description="Professional repair for faucets, sinks, toilets, and pipes.", price=Decimal("99.00"), duration_minutes=75, is_active=True),
            ]
            db.add_all(services)
            db.flush()

            db.add(
                Booking(
                    user_id=customer.id,
                    service_id=services[0].id,
                    booking_date=date.today() + timedelta(days=7),
                    start_time=time(10, 0),
                    customer_notes="Please arrive at the main entrance.",
                    status=BookingStatus.PENDING,
                    total_price=services[0].price,
                )
            )
            db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_data()
    print("ServiceHub demo data seeded.")
