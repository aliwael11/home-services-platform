# Glossary (Ubiquitous Language) — AL TAMAYOZ

Everyone — product, design and engineering — uses these exact terms in docs, code, database tables and API names.
If a concept isn't here, add it before naming it in code.

| Term (EN / code) | Arabic | Definition |
|---|---|---|
| **Customer** | العميل | A person who books services through the mobile app. Identified by phone number. |
| **Admin** | المسؤول / موظف العمليات | Company staff who manage orders, catalog and teams via the dashboard. |
| **Category** | القسم | Top-level grouping of services: `CLEANING`, `PEST_CONTROL`, `PIGEON_CONTROL`. |
| **Service** | الخدمة | A bookable offering within a category, e.g. "Water tank cleaning". |
| **Service Option** | خيار الخدمة | A variant of a service with its own price, e.g. "Ground tank up to 10 m³". A customer books an option, not a service. |
| **Inspection pricing** | التسعير بعد المعاينة | An option without a fixed price; final price is set by an admin after an on-site visit. |
| **City** | المدينة | A city or governorate in Asir that the company covers. |
| **Order** | الطلب | A customer's booking of one service option at a specific address, date and time slot. |
| **Order Number** | رقم الطلب | Human-friendly identifier shown to users, e.g. `TM-1041`. Different from the internal database ID. |
| **Time Slot** | الفترة / الموعد | The start time window for a visit, e.g. 10:00 AM. |
| **Order Status** | حالة الطلب | One of `NEW`, `CONFIRMED`, `ON_THE_WAY`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`. |
| **Status History** | سجل الحالات | Audit log of every status change of an order (who, when, from → to, reason). |
| **Team** | الفريق | A group of company technicians that serves one category and is based in a city. |
| **Assignment** | الإسناد | Linking an order to a team. Moves a `NEW` order to `CONFIRMED`. |
| **Payment Method** | طريقة الدفع | `CASH` (on service) or `ONLINE` (mada, Apple Pay, STC Pay via gateway). |
| **Rating** | التقييم | A 1–5 star score and optional comment a customer leaves on a completed order. |
| **OTP** | رمز التحقق | One-time password sent by SMS for customer login. |
