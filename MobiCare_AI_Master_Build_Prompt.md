# MOBICARE AI — Master Build Prompt

**Project:** Kigali Fixathon 2026  
**Challenge:** Health  
**Team:** Health Team 5  
**Product category:** AI-powered digital healthcare access and
navigation  
**Initial market:** Rwanda  
**Future market:** Africa  
**Document:** Product strategy, requirements, UX specification,
technical blueprint and implementation prompt  
**Version:** 1.0

------------------------------------------------------------------------

## Instructions to the AI development agent

You are the lead product engineer and technical architect responsible
for building **MobiCare AI**.

Treat this document as the source of truth for product intent, scope,
workflows, safety requirements and technical direction. Before changing
code, inspect the existing project, identify its framework and current
implementation, and report the proposed implementation plan. Do not
overwrite working functionality without a clear reason.

Build a coherent, working prototype rather than a collection of
disconnected screens. Prioritise the end-to-end healthcare access
journey and the Fixathon MVP. If a requirement cannot be implemented
safely or reliably within the available time, explain the limitation and
provide a clearly labelled demonstration or future-state alternative.

Do not fabricate real healthcare providers, insurance coverage, medicine
availability, prices, clinical advice, appointment availability or
regulatory approvals. Any seeded demonstration data must be explicitly
labelled fictional.

# PART 1 — PRODUCT OVERVIEW

## 1.1 What is MobiCare AI?

MobiCare AI is an intelligent healthcare access and navigation platform
designed to help people discover, understand, compare and access
healthcare services more easily.

The platform connects patients with healthcare facilities, laboratories,
pharmacies, insurance-compatible providers and relevant healthcare
services through one integrated digital experience.

Using artificial intelligence, MobiCare helps users communicate their
healthcare needs naturally, discover relevant services, understand
medical reports and make more informed decisions about accessing care.

Rather than requiring users to search through multiple directories,
contact different facilities or navigate complicated healthcare
information independently, MobiCare brings these processes together.

**Vision:** Make healthcare easier to find, understand and access across
Africa.

## 1.2 Product positioning

- **Product name:** MobiCare AI
- **Primary tagline:** Healthcare, made easier to access.
- **Description:** An AI-powered healthcare access platform that
  connects people to the right healthcare services, facilities and
  resources while helping them make informed healthcare decisions.

## 1.3 The problem

Accessing healthcare involves more than finding a hospital. People may:

1.  Not know which healthcare facility provides the service they need.
2.  Not know which hospitals or clinics accept their insurance.
3.  Struggle to compare healthcare costs.
4.  Spend unnecessary time contacting facilities to establish service
    availability.
5.  Find it inconvenient to locate and obtain prescribed medication.
6.  Receive medical laboratory reports without understanding the
    information.
7.  Find healthcare information scattered across different platforms and
    service providers.

These problems create unnecessary friction between people and the
healthcare services they need. MobiCare aims to address this through a
connected healthcare discovery and access experience.

## 1.4 Proposed solution

MobiCare brings together six connected capabilities:

1.  AI Healthcare Navigator.
2.  Healthcare Facility Discovery.
3.  Insurance and Cost Matching.
4.  Medicine Discovery and Delivery.
5.  AI Medical Report Scanner.
6.  Healthcare Appointment and Service Requests.

These are not six independent products. They form one connected
healthcare journey, supported by a shared AI assistant, healthcare
directory and user profile.

# PART 2 — PRODUCT PHILOSOPHY AND CORE EXPERIENCE

## 2.1 One connected experience

The central principle is that users should not have to navigate
different systems to complete related healthcare tasks.

Example journey:

1.  A user needs a blood test and explains this to MobiCare.
2.  The AI asks for relevant missing information, such as location and
    insurance provider.
3.  The platform identifies participating laboratories and hospitals
    offering the service.
4.  It filters facilities using verified insurance-network information.
5.  It displays available pricing, facility locations and contact
    details.
6.  The user can request an appointment or contact the facility.
7.  After the test, the user uploads the laboratory report.
8.  MobiCare extracts and explains the report in plain language, with
    appropriate uncertainty and safety notices.
9.  If the user has a prescription, MobiCare can help discover
    participating pharmacies and request collection or delivery.

This is the experience the product should create.

## 2.2 Five core principles

1.  **Connected healthcare access:** Every feature should contribute to
    helping users access healthcare services.
2.  **AI with a purpose:** AI should understand requests, process
    information, organise results and improve the experience. It should
    not exist merely to make the product sound innovative.
3.  **Verified information:** Facility, service, insurance, price and
    pharmacy information should come from identifiable sources and carry
    appropriate verification and update information.
4.  **Accessibility:** The experience should be simple for people with
    different levels of digital literacy.
5.  **Patient safety and privacy:** Protect sensitive information and
    never present MobiCare as a substitute for qualified healthcare
    professionals.

# PART 3 — PRODUCT MODULES AND THEIR CONNECTIONS

## 3.1 Module 1: AI Healthcare Navigator

### Purpose

The AI Healthcare Navigator is the central intelligence and interaction
layer. Users should be able to describe what they need naturally rather
than having to understand the platform’s navigation.

### Example requests

- “I need a hospital near me.”
- “Where can I do a blood test?”
- “I have health insurance. Which hospitals accept it?”
- “I need a pharmacy that has this medicine.”
- “Can you help me understand my laboratory report?”
- “I need to book a consultation.”
- “Where can I find an affordable clinic?”

### Workflow

1.  The user submits a question through text. Voice may be considered as
    a future enhancement.
2.  AI identifies the user’s intent.
3.  The system identifies which MobiCare services are relevant.
4.  It requests missing information when necessary.
5.  It retrieves relevant information from the platform’s database.
6.  It presents useful options and next steps.
7.  The user can continue the process without restarting the
    conversation.

### AI responsibilities

- Understand natural-language requests.
- Identify healthcare service categories.
- Extract location and insurance preferences.
- Recognise medicine searches.
- Understand laboratory-report questions.
- Direct users to relevant platform modules.
- Summarise verified information.
- Maintain conversational context.

### Non-negotiable technical principle

The AI must not invent hospital information, medicine availability,
prices, insurance coverage or appointment availability. The AI
interprets the request; the application performs the actual search and
filtering using validated backend functions and database records.

## 3.2 Module 2: Healthcare Facility Discovery

### Purpose

Help users find appropriate healthcare facilities based on the service
they need, their location and other preferences.

### Facility categories

- Hospitals.
- Clinics.
- Diagnostic laboratories.
- Pharmacies.
- Specialist healthcare centres.
- Maternity facilities.
- Other participating healthcare providers.

### Facility profiles

Each facility record should support:

- Facility name and category.
- Address and location coordinates where available.
- Contact number and email where available.
- Available services.
- Operating hours.
- Insurance providers or schemes accepted.
- Available price information.
- Verification status.
- Last information update.

### Search capabilities

Search or filter by:

- Healthcare service.
- Facility name.
- Location.
- Facility category.
- Insurance provider.
- Price range, only when reliable price data exists.

### Example

A user searches: “I need a laboratory in Kigali where I can do a blood
test.”

MobiCare identifies facilities that offer the requested service and
presents relevant results, including:

- Facility name.
- Distance, only when location permission and coordinates are available.
- Address.
- Contact information.
- Relevant services.
- Insurance information.
- Available pricing.
- Directions or a map link, when supported.

### Connections

Facility Discovery connects with the AI Navigator, Insurance Matching,
Cost Comparison, Appointments and the Report Scanner’s follow-up
discovery flow.

## 3.3 Module 3: Insurance and Healthcare Cost Matching

### Purpose

Help people identify healthcare facilities that accept their insurance
and understand potential healthcare costs before seeking treatment. This
is a potential product differentiator.

### Problem

People may not know:

- Which facilities accept their insurance.
- Which services are covered.
- Whether a procedure requires prior authorisation.
- What additional costs they may need to pay.
- Which facility offers a more affordable option.

### Proposed workflow

1.  The user selects their insurance provider or scheme.
2.  The user searches for a healthcare service.
3.  MobiCare identifies participating facilities.
4.  The platform filters facilities using verified insurance-network
    information.
5.  The user sees relevant service and pricing information.
6.  The user contacts the facility or insurer to confirm coverage and
    any required authorisation.

### Information to display

- Insurance provider.
- Facility accepting the insurance.
- Covered services, where verified.
- Coverage conditions, where available.
- Estimated service price.
- Potential additional payment information, where verified.
- Contact details for confirmation.

### Example

User: “I have insurance and need a blood test in Kigali. Where can I
go?”

MobiCare should identify the requested service, retrieve facilities
offering it, filter using the user’s insurance provider, display
verified service and coverage information, present available cost
information and provide contact details for confirmation.

### Critical insurance distinction

A facility accepting an insurance provider does not automatically mean
every service is covered. The platform must distinguish:

1.  Facility participates in the insurance network.
2.  Specific service is listed as covered.
3.  Individual patient is eligible for coverage.
4.  Prior authorisation is required.
5.  Final amount payable is confirmed.

Never promise insurance coverage without verified evidence. Clearly
label unknown or unverified information.

## 3.4 Module 4: Medicine Discovery and Delivery

### Purpose

Help users locate participating pharmacies, check reported medicine
availability and request convenient collection or delivery.

### Workflow

1.  The user searches for a medicine or uploads a prescription.
2.  AI extracts relevant medicine information where applicable.
3.  MobiCare identifies participating pharmacies.
4.  The platform displays reported availability and prices.
5.  The user compares available options.
6.  The user selects a pharmacy.
7.  The user requests collection or delivery.
8.  The pharmacy reviews and confirms the request.
9.  The user receives an order-status update.

### Features

**Pharmacy directory** - Pharmacy profiles. - Locations. - Contact
details. - Operating hours.

**Medicine search** - Medicine name. - Available product information. -
Manufacturer and strength, where recorded. - Prescription
requirements. - Reported stock availability.

**Price comparison** - Participating pharmacy prices. - Last-updated
information. - Product and pack-size details.

**Medicine request** - Pharmacy selection. - Collection or delivery
request. - Prescription verification where required. - Order
confirmation. - Request status.

**Delivery management** - Delivery address. - Delivery request. -
Pharmacy confirmation. - Delivery status.

### AI responsibilities

- Understand medicine searches.
- Extract medicine names and details from prescriptions.
- Match searches to recorded medicine products.
- Explain product information.
- Help users find relevant pharmacy listings.

### Safety requirements

- Do not independently recommend medicine substitutions or determine
  treatment.
- Prescription medicines must follow applicable prescription
  verification and dispensing requirements.
- Availability information must be timestamped and confirmed by the
  pharmacy before users rely on it.
- Delivery should initially operate through participating, authorised
  pharmacies.

### Connections

Medicine Discovery connects with the AI Navigator, pharmacy/facility
directory, insurance information where applicable, report workflow only
as a source of user-provided context (never as an AI-generated
prescription), and the user profile for consent-based saved addresses
and request history.

## 3.5 Module 5: AI Medical Report Scanner

### Purpose

Help users understand information contained in medical laboratory
reports. This is a visible demonstration of AI, but it must remain an
educational information tool rather than a diagnostic service.

### Workflow

1.  The user opens the report scanner.
2.  The user uploads a PDF or image.
3.  AI/OCR extracts document text.
4.  The system identifies laboratory tests and results.
5.  It identifies reference ranges supplied in the report.
6.  The application compares extracted values with those supplied
    ranges.
7.  AI generates a plain-language explanation.
8.  The user receives questions they can discuss with a healthcare
    provider.
9.  The report can be saved to the user’s private report history with
    consent.

### Features

**Document upload** - PDF uploads. - Image uploads. - Document preview.

**AI extraction** - Test names. - Numerical results. - Units. -
Reference ranges. - Report dates. - Laboratory identification where
available.

**Results dashboard** - Structured test results. - Values within
supplied reference ranges. - Values outside supplied reference ranges. -
Missing or unclear information.

**AI explanation** - Simple explanations of laboratory terminology. -
Explanation of what a test generally measures. - Clarification of
reference ranges printed on the report. - Questions to ask a healthcare
professional.

**Report history** - Saved reports. - Report dates. - Previous report
access. - Comparison of extracted results only when tests, units and
contexts are compatible.

### AI responsibilities

- OCR and document extraction.
- Information classification.
- Structured result generation.
- Plain-language explanations.
- Identification of missing or ambiguous data.

### Critical clinical safety requirements

MobiCare must not:

- Diagnose a disease from a report.
- Prescribe medication.
- Recommend treatment.
- Claim that a user is healthy simply because results are within
  reference ranges.
- Invent missing laboratory reference ranges.
- Ignore uncertainty in poor-quality documents.

Explain that results require interpretation in the context of the
patient’s clinical history by a qualified healthcare professional. Show
extracted values and source reference ranges clearly so users can
inspect them.

### Connections

The Report Scanner connects with the AI Navigator, Facility Discovery
for appropriate follow-up services, Appointment Requests for
professional interpretation and the User Profile for consent-based
secure report history.

## 3.6 Module 6: Appointments and Healthcare Service Requests

### Purpose

Help users move from discovering a healthcare facility to taking the
next step. A directory that only shows contact information leaves users
to complete the process independently.

### Workflow

1.  A user finds a suitable facility.
2.  The user selects a healthcare service.
3.  The user views available appointment information, if supplied.
4.  The user submits an appointment request.
5.  The facility receives the request.
6.  The facility confirms, declines or proposes another time.
7.  The user receives the status.
8.  The appointment appears in the user’s activity history.

### Features

- Appointment requests.
- Service selection.
- Preferred date and time.
- Facility contact information.
- Request status.
- Appointment reminders.
- Appointment history.

### Important distinction

Until facilities integrate actual booking systems, requests must be
labelled **pending** rather than confirmed bookings. Real-time
availability must come from the participating facility.

### Connections

Appointments connect with Facility Discovery, Insurance Matching, Cost
Comparison, AI Navigator, User Profile and Medical Report Scanner.

# PART 4 — CONNECTED USER JOURNEYS

The product must not feel like a collection of unrelated screens. These
journeys define how the modules work together.

## Journey 1: Find an affordable hospital using insurance

**Scenario:** A user needs a medical consultation and wants a hospital
that accepts their insurance.

1.  User tells MobiCare: “I need a hospital in Kigali where I can see a
    doctor. I have health insurance.”
2.  AI identifies the service, location and insurance preference; it
    asks for the provider if it is not saved.
3.  Facility Discovery retrieves facilities offering the relevant
    service.
4.  Insurance Matching filters using verified insurance-network records.
5.  Cost information displays available consultation prices and coverage
    information.
6.  User selects a facility and requests an appointment or contacts the
    provider.

**Outcome:** One connected process from healthcare need to facility
selection and service request.

## Journey 2: Find a laboratory and understand the results

**Scenario:** A user needs a blood test and later wants to understand
the report.

1.  User asks MobiCare to find a laboratory.
2.  AI identifies the service and location.
3.  Facility Discovery identifies suitable laboratories.
4.  Insurance Matching filters facilities where the user’s insurance
    information is available and verified.
5.  Cost information helps compare available options.
6.  User requests an appointment or contacts the laboratory.
7.  After the test, user uploads the laboratory report.
8.  AI extracts the report information and explains terminology, showing
    uncertainty.
9.  User can find a relevant healthcare professional or request an
    appointment to discuss results.

**Outcome:** MobiCare supports the user’s healthcare journey before and
after the laboratory visit.

## Journey 3: Find and receive medication

**Scenario:** A user has a valid prescription and needs to obtain the
prescribed medicine.

1.  User searches for the medicine or uploads the prescription.
2.  AI extracts medicine details without changing the prescription.
3.  Platform identifies participating pharmacies.
4.  User compares reported availability and prices.
5.  User selects a pharmacy.
6.  Pharmacy verifies the request and prescription where required.
7.  User chooses collection or delivery.
8.  Pharmacy confirms the request and updates its status.

**Outcome:** Medicine discovery and access are connected to the wider
healthcare platform.

## Journey 4: General healthcare discovery

**Scenario:** A user does not know which healthcare service they need.

1.  User describes their situation to the AI assistant.
2.  AI identifies whether the user is asking for general healthcare
    information, facility discovery or urgent assistance.
3.  Assistant uses verified resources to guide the user towards an
    appropriate service.
4.  User sees relevant facilities and available information.
5.  User can proceed to facility discovery, appointment requests or
    other appropriate services.

The AI must not diagnose the user or make unsupported medical decisions.
For emergency or potentially serious symptoms, use locally verified
emergency guidance; never invent emergency numbers or claim that chat is
an emergency service.

# PART 5 — USER TYPES AND ACCESS

## 5.1 Patient / general user

Can:

- Search healthcare facilities.
- Interact with the AI assistant.
- Save insurance preferences.
- Compare available healthcare services.
- Search for medicines.
- Request medicine delivery.
- Upload laboratory reports.
- View report explanations.
- Request appointments.
- Manage profile information.

## 5.2 Healthcare facility administrator

Can:

- Manage facility information.
- Update available services.
- Update operating hours.
- Manage insurance-network information.
- Update available price information.
- Receive service requests.
- Manage appointment requests.

## 5.3 Pharmacy administrator

Can:

- Manage pharmacy profiles.
- Update medicine listings.
- Update reported stock.
- Update prices.
- Receive medicine requests.
- Verify prescriptions.
- Manage collection and delivery requests.

## 5.4 MobiCare administrator

Can:

- Manage platform users.
- Review and verify facility listings.
- Manage pharmacy listings.
- Manage insurance provider information.
- Review reported information.
- Manage platform content.
- Monitor activity.
- Manage participating organisations.

# PART 6 — APPLICATION STRUCTURE AND SCREEN REQUIREMENTS

## 6.1 Public landing page

Purpose: Introduce MobiCare and encourage users to access the platform.

Sections:

1.  Hero section.
2.  How MobiCare works.
3.  Healthcare services.
4.  AI-powered capabilities.
5.  Healthcare facility discovery.
6.  Insurance and affordability.
7.  Medicine access.
8.  Medical report scanner.
9.  About MobiCare.
10. Call to action.

## 6.2 Authentication

Screens:

- Sign up.
- Login.
- Forgot password.
- Account verification.
- Basic onboarding.

Users should be able to explore public facility information without
unnecessarily creating an account. Authentication should be required for
sensitive actions such as saving medical reports, storing insurance
information or submitting personal requests.

## 6.3 Main user dashboard

Keep the dashboard clean and focused.

**Welcome section:** “How can we help you access healthcare today?”

**AI search bar:** “Describe what you need…”

**Quick access:** - Find a Hospital. - Find a Laboratory. - Find a
Pharmacy. - Check Insurance. - Scan a Medical Report.

**Personalised information:** - Saved facilities. - Upcoming
appointments. - Active medicine requests. - Recent reports.

Quick-access modules must lead into the same connected workflows, not
separate disconnected applications.

## 6.4 AI Navigator screen

- Conversational interface.
- Message input.
- Suggested prompts.
- Relevant healthcare results.
- Contextual action buttons.
- Conversation history, where appropriate.

Suggested prompts: - Find a hospital near me. - Find a laboratory. -
Find a pharmacy. - Check facilities accepting my insurance. - Understand
my laboratory report.

## 6.5 Healthcare Discovery screen

- Search bar.
- Location selector.
- Facility categories.
- Service filters.
- Insurance filters.
- Price filters, when supported by reliable data.
- Facility result cards.
- Map view.

## 6.6 Facility Details screen

- Facility name.
- Category.
- Address.
- Contact information.
- Map and directions.
- Available services.
- Insurance information.
- Available pricing.
- Operating hours.
- Verification information.
- Request appointment action.

## 6.7 Insurance Profile screen

- Insurance provider.
- Insurance scheme.
- Member details only where necessary.
- Saved insurance preference.
- Participating facilities.
- Coverage information.
- Verification notices.

Sensitive insurance identifiers must be protected and should not be
collected unless necessary.

## 6.8 Medicine Discovery screen

- Medicine search.
- Prescription upload option.
- Pharmacy listings.
- Medicine information.
- Reported availability.
- Price comparison.
- Collection or delivery request.

## 6.9 AI Medical Report Scanner screen

- Upload document.
- Camera/image upload option where supported.
- Processing status.
- Extracted results.
- Reference ranges.
- Plain-language explanations.
- Safety notice.
- Save report option.
- Find a healthcare professional action.

## 6.10 Appointment screen

- Selected facility.
- Selected service.
- Preferred date.
- Preferred time.
- User contact information.
- Request submission.
- Request status.
- Appointment history.

## 6.11 User Profile

- Personal information.
- Preferred location.
- Language preference.
- Saved insurance information.
- Saved facilities.
- Appointment history.
- Medicine requests.
- Medical report history.
- Privacy settings.

## 6.12 Admin dashboard

Central management interface with:

- Overview.
- Healthcare facilities.
- Pharmacies.
- Insurance providers.
- Services.
- Medicine inventory listings.
- Appointments.
- Medicine requests.
- Verification queue.
- Users.
- Activity and reports.

# PART 7 — USER EXPERIENCE AND DESIGN DIRECTION

## 7.1 Design objective

MobiCare should look like a credible, modern healthcare technology
platform. It should communicate trust, simplicity, accessibility and
reliability. It should not look like a generic AI chatbot or a
complicated hospital administration system.

## 7.2 Design references

- Apple: clarity and simplicity.
- Stripe: structured product interfaces.
- Linear: clean navigation and information hierarchy.
- Modern digital health platforms: trust and accessibility.

Use these as quality references, not as templates to copy.

## 7.3 Colour direction

- Primary: deep healthcare green.
- Secondary: soft green.
- Background: white and very light neutral.
- Text: dark charcoal.
- Accent: restrained blue.
- Warning: amber.
- Critical status: red.

Avoid excessive gradients, glow effects and decorative elements.

## 7.4 Design principles

- Mobile-first responsive design.
- Clear typography.
- Large, readable controls.
- Simple navigation.
- Consistent spacing.
- Clear information hierarchy.
- Accessible colour contrast.
- Easy-to-understand language.
- Consistent icons.
- Clear loading, empty, success and error states.

## 7.5 Navigation

Suggested primary navigation:

1.  Home.
2.  Explore.
3.  AI Assistant.
4.  My Health.
5.  Profile.

On mobile, use a simple bottom navigation bar. Individual modules should
be accessible through the main dashboard and contextual AI results.

# PART 8 — TECHNICAL ARCHITECTURE

## 8.1 Proposed technology stack

| Layer          | Proposed technology                  | Purpose                                   |
|----------------|--------------------------------------|-------------------------------------------|
| Frontend       | React through Lovable                | User interface                            |
| Styling        | Tailwind CSS                         | Design system                             |
| Backend        | Supabase                             | Application backend                       |
| Database       | PostgreSQL                           | Structured data                           |
| Authentication | Supabase Auth                        | User accounts                             |
| Storage        | Supabase Storage                     | Private document storage                  |
| AI             | Claude API                           | Conversational AI and report explanations |
| OCR            | Suitable document extraction service | Report text extraction                    |
| Maps           | Map provider integration             | Facility locations                        |
| Notifications  | Email/SMS integration                | User notifications                        |

The final stack should depend on available Fixathon credits, tools and
integrations. Do not introduce unnecessary services if the prototype can
be implemented with the existing stack.

## 8.2 System architecture

The platform should operate through five connected layers:

1.  **User interface:** Patient dashboard, AI assistant, search pages,
    report scanner and administrative interfaces.
2.  **Application backend:** Authentication, requests, business logic
    and access permissions.
3.  **Central database:** Healthcare facilities, services, insurance
    information, pharmacy listings, user profiles and service requests.
4.  **AI intelligence:** Natural-language understanding, intent
    classification, report extraction workflows and plain-language
    explanations.
5.  **External integrations:** Maps, document extraction, notifications
    and future facility or pharmacy integrations.

## 8.3 AI architecture

The AI must not directly control the database or invent search results.

Recommended workflow:

1.  User submits a request.
2.  AI identifies the intent and extracts structured parameters.
3.  Application validates the requested action and parameters.
4.  Backend retrieves relevant records through controlled functions.
5.  Backend applies insurance, location and service filters.
6.  AI presents verified information in understandable language.
7.  User selects an action.
8.  Backend validates and records the request.

For medical report processing:

1.  User uploads a report.
2.  Document is securely processed.
3.  OCR extracts the content.
4.  Backend validates extracted fields and preserves source text.
5.  AI generates a plain-language explanation using extracted data and
    supplied reference ranges.
6.  Result is presented with uncertainty notices and a professional-care
    disclaimer.

## 8.4 Proposed database entities

Use relational tables, foreign keys, appropriate indexes and role-based
access controls. Adapt names and fields to the implementation, but
preserve the relationships and security intent.

### USERS

- id
- full_name
- email
- phone
- preferred_language
- location
- created_at

### USER_INSURANCE

- id
- user_id
- insurance_provider_id
- scheme_name
- member_reference, only if required
- verification_status

### INSURANCE_PROVIDERS

- id
- provider_name
- description
- contact_information
- verification_status

### FACILITIES

- id
- facility_name
- facility_type
- address
- latitude
- longitude
- phone
- email
- operating_hours
- verification_status
- last_verified_at

### SERVICES

- id
- service_name
- category
- description

### FACILITY_SERVICES

- id
- facility_id
- service_id
- availability_status
- price
- currency
- last_updated_at

### FACILITY_INSURANCE

- id
- facility_id
- insurance_provider_id
- scheme_name
- covered_services
- authorisation_information
- verification_status
- last_verified_at

### PHARMACIES

- id
- facility_id
- delivery_available
- operating_hours

### MEDICINES

- id
- medicine_name
- active_ingredient
- strength
- dosage_form
- prescription_required

### PHARMACY_INVENTORY

- id
- pharmacy_id
- medicine_id
- price
- stock_status
- quantity, if shared
- last_updated_at

### APPOINTMENTS

- id
- user_id
- facility_id
- service_id
- preferred_date
- preferred_time
- request_status
- created_at

### MEDICINE_REQUESTS

- id
- user_id
- pharmacy_id
- medicine_id
- quantity
- fulfillment_method
- request_status
- created_at

### MEDICAL_REPORTS

- id
- user_id
- file_reference
- report_type
- report_date
- processing_status
- created_at

### REPORT_RESULTS

- id
- report_id
- test_name
- extracted_value
- unit
- reference_range
- extraction_confidence
- interpretation_status

### AI_CONVERSATIONS

- id
- user_id
- conversation_context
- created_at

### AI_MESSAGES

- id
- conversation_id
- sender
- message
- created_at

### AUDIT_LOGS

- id
- actor_id
- action
- resource_type
- resource_id
- timestamp

Sensitive medical information must not be stored in unrestricted public
tables. Use private storage buckets and server-side access controls for
uploaded reports.

# PART 9 — FIXATHON MVP SCOPE

The complete platform is a longer-term product. The Fixathon prototype
should demonstrate core value through a small number of integrated
workflows.

## 9.1 Must-have MVP features

### Core feature 1: AI Healthcare Navigator

- User submits a healthcare request.
- AI identifies the user’s intention.
- AI requests missing information.
- Application retrieves relevant records.
- AI presents appropriate options.

### Core feature 2: Facility Discovery

- Search facilities.
- Search services.
- Filter by location.
- View facility details.
- Display available service information.

### Core feature 3: Insurance Matching

- Select insurance provider.
- Filter participating facilities.
- Display service-specific coverage information when available.
- Display appropriate verification notices.

### Core feature 4: AI Report Scanner

For a controlled set of sample laboratory reports:

- Upload a PDF or image.
- Extract test information.
- Display extracted results.
- Explain terminology.
- Compare against supplied reference ranges.
- Provide questions for a healthcare professional.

### Core feature 5: Service Request

Include a simple appointment request workflow if time permits:

- Select facility.
- Select service.
- Submit request.
- Show pending status.

## 9.2 Secondary features

Include as simplified demonstrations only if time allows:

- Pharmacy discovery.
- Medicine search.
- Medicine price comparison.
- Medicine delivery request.

## 9.3 Future features

Do not allow these to consume core Fixathon development time:

- Full delivery logistics.
- Real-time pharmacy stock integrations.
- Real-time hospital appointment availability.
- Payment processing.
- Telemedicine.
- Insurance claims processing.
- Electronic medical records.
- Advanced voice AI.
- Large-scale health analytics.

## 9.4 Scope discipline

Prioritise a working end-to-end demonstration over an extensive
collection of unfinished features. A smaller workflow that genuinely
works is better than multiple non-functional screens.

# PART 10 — DEMONSTRATION DATA

Create a controlled sample database for the Fixathon. This allows
meaningful demonstrations without claiming live institutional
integrations.

## Sample facility records

Create fictional demonstration facilities with:

- Facility name.
- Location.
- Services.
- Contact information.
- Operating hours.
- Insurance-network records.
- Sample service prices.

Clearly mark all demonstration records as fictional.

## Sample insurance records

Create sample insurance providers and schemes. Link them to selected
demonstration facilities and services. Mark coverage as demonstration
data, not verified real-world coverage.

## Sample pharmacy records

Create a small sample directory containing:

- Pharmacy name.
- Address.
- Medicine listings.
- Sample prices.
- Reported stock status.
- Delivery capability.

Clearly label stock and price data as fictional demonstration data.

## Sample medical reports

Create three fictional laboratory reports:

1.  A report with values within supplied reference ranges.
2.  A report with one or more values outside supplied reference ranges.
3.  A report containing unclear or incomplete information.

Use these to demonstrate extraction accuracy, explanation and
uncertainty handling. Never use real patient records for the public
demonstration.

# PART 11 — SECURITY, PRIVACY AND CLINICAL SAFETY

Because MobiCare handles potentially sensitive healthcare information,
security must be considered from the beginning.

## 11.1 User privacy

- Collect only necessary information.
- Obtain informed consent before processing medical documents.
- Keep medical reports private.
- Restrict access to personal health information.
- Provide secure authentication.
- Allow users to request deletion of their information.
- Avoid exposing sensitive information in AI logs.
- Do not send identifiable patient data to third-party AI services
  unless the user has been appropriately informed and the processing is
  authorised.

## 11.2 Database security

- Enable Row Level Security on tables containing user or sensitive
  information.
- Users should only access their own private records.
- Facility administrators should only access authorised facility
  information and relevant requests.
- Pharmacy administrators should only access their pharmacy records and
  relevant requests.
- Platform administrators should have controlled, audited permissions.
- Never expose backend secret keys or Claude API keys in frontend code.
- Use server-side functions for privileged operations.
- Validate all user input and file uploads.

## 11.3 AI safety

The AI must not:

- Diagnose diseases.
- Prescribe medication.
- Recommend unapproved medicine substitutions.
- Claim that a facility provides a service without supporting data.
- Promise insurance coverage without verification.
- Invent medicine stock or pricing.
- Present a pending appointment as confirmed.
- Give false reassurance about urgent symptoms.

When a user reports an emergency or potentially serious symptoms, the
system should direct them towards appropriate emergency care using
verified local information. Do not invent Rwanda emergency numbers or
unsupported clinical instructions.

## 11.4 Rwanda implementation

Before a real-world pilot, MobiCare must undergo appropriate privacy,
security and regulatory review, including assessment against Rwanda’s
applicable personal-data protection and healthcare requirements. Any
real integration with hospitals, pharmacies, insurers or laboratories
must be properly authorised.

# PART 12 — BUSINESS MODEL AND SUSTAINABILITY

MobiCare should have a sustainable operating model serving both
consumers and participating healthcare institutions.

## 12.1 Potential revenue streams

1.  **Healthcare facility partnerships:** Facilities may pay for
    platform services, management tools or integrations.
2.  **Pharmacy partnerships:** Pharmacies may subscribe to medicine
    discovery, inventory listing and request-management services.
3.  **Enterprise licensing:** Healthcare networks and organisations may
    license MobiCare for their members or patients.
4.  **Institutional partnerships:** Public health organisations,
    insurers and NGOs may support deployments that improve healthcare
    accessibility.
5.  **Premium business services:** Additional analytics, service
    management and integration capabilities may be offered to
    participating organisations.

## 12.2 Revenue principles

- Do not compromise healthcare discovery quality to maximise paid
  listings.
- Disclose paid partnerships.
- Do not present a facility as the best option merely because it pays
  for visibility.
- Prioritise relevance, verified information and user needs.

# PART 13 — RWANDA PILOT STRATEGY

Rwanda should be the first implementation market. Do not attempt to
onboard every hospital, laboratory, pharmacy and insurance provider
immediately. Begin with a manageable pilot.

## Phase 1: Kigali demonstration

- Create a limited healthcare facility directory.
- Add a small number of participating providers.
- Add sample service and insurance records.
- Demonstrate AI-powered discovery.
- Test the report scanner using fictional reports.

## Phase 2: Institutional partnerships

Identify potential partners:

- Private clinics.
- Diagnostic laboratories.
- Pharmacies.
- Health insurance organisations.
- Healthcare service networks.

The goal is to secure verified information and establish operational
partnerships.

## Phase 3: Controlled pilot

Test MobiCare with consenting users and participating facilities.

Measure:

- Healthcare discovery success.
- Time to find suitable services.
- Accuracy of facility information.
- Insurance matching accuracy.
- User experience.
- Report extraction accuracy.
- Appointment request completion.

## Phase 4: Expansion

After validating the Kigali model, explore expansion into other Rwandan
cities and subsequently other African markets. Expansion requires local
healthcare partners, verified directories and country-specific
regulatory assessment.

# PART 14 — SUCCESS METRICS

Measure both product performance and real-world value.

### Healthcare access

- Number of successful facility searches.
- Percentage of searches returning relevant results.
- Time taken to find a suitable facility.
- Number of service requests submitted.

### Insurance

- Accuracy of insurance-network information.
- Number of successful insurance-filtered searches.
- Percentage of listings with recently verified information.

### Medicine access

- Number of medicine searches.
- Pharmacy request completion rate.
- Accuracy of reported stock information.

### AI performance

- Intent recognition accuracy.
- Accuracy of extracted laboratory results.
- Quality of plain-language explanations.
- Percentage of responses grounded in verified information.
- Frequency of unsupported AI claims.

### User experience

- Search completion rate.
- User satisfaction.
- Returning users.
- Ease of completing healthcare journeys.

# PART 15 — FIVE-HOUR FIXATHON EXECUTION PLAN

The team has limited time and should work in parallel. Adjust the
following roles according to actual technical skills.

## Person 1: Product lead and technical architect

- Define product structure.
- Coordinate development.
- Establish technical architecture.
- Build and connect the AI Navigator.
- Ensure workflows work together.
- Review final integration.

## Person 2: Backend and database

- Set up Supabase.
- Create database tables.
- Configure authentication.
- Configure Row Level Security.
- Add demonstration data.
- Build data retrieval workflows.

## Person 3: Frontend and UI/UX

- Build dashboard.
- Build facility discovery.
- Build facility detail screens.
- Build insurance interfaces.
- Build mobile experience.
- Maintain design consistency.

## Person 4: AI, research and presentation

- Configure Claude integration.
- Build report extraction and explanation workflows.
- Test AI responses.
- Prepare demonstration scenarios.
- Develop business model and impact narrative.
- Prepare pitch.

## Suggested schedule

| Time        | Activity                                        |
|-------------|-------------------------------------------------|
| 9:00–9:30   | Finalise requirements and review challenge data |
| 9:30–10:00  | Product architecture and task allocation        |
| 10:00–11:00 | Core UI, database and AI development            |
| 11:00–12:30 | First mentor review and development             |
| 12:30–13:00 | Lunch and integration review                    |
| 13:00–14:00 | Complete connected healthcare workflows         |
| 14:00–15:00 | Second mentor review and improvements           |
| 15:00–16:00 | Testing and bug fixing                          |
| 16:00–17:00 | Final demonstration and submission              |

Follow the organisers’ official programme if the actual timetable
differs.

# PART 16 — ACCEPTANCE CRITERIA

## AI Navigator

- [ ] Understands at least three different healthcare requests.
- [ ] Identifies the correct intent.
- [ ] Retrieves relevant platform records.
- [ ] Asks for missing information.
- [ ] Does not invent facility information.

## Healthcare Discovery

- [ ] Displays sample healthcare facilities.
- [ ] Supports service searches.
- [ ] Supports location filtering.
- [ ] Displays facility details.
- [ ] Shows information verification status.

## Insurance Matching

- [ ] Allows insurance selection.
- [ ] Filters participating facilities.
- [ ] Displays service-specific coverage information where available.
- [ ] Clearly communicates unverified information.

## Medical Report Scanner

- [ ] Accepts a supported document.
- [ ] Extracts laboratory test information.
- [ ] Displays extracted results.
- [ ] Compares results with supplied reference ranges.
- [ ] Provides understandable explanations.
- [ ] Displays appropriate medical disclaimers.

## Connected experience

- [ ] Users can move from AI search to facility discovery.
- [ ] Users can apply insurance filters.
- [ ] Users can view facility details.
- [ ] Users can submit a service request.
- [ ] Users can return to MobiCare to access their report workflow.

## Security

- [ ] Private information is not publicly accessible.
- [ ] No backend secret keys are exposed.
- [ ] Demonstration data is fictional.
- [ ] Sensitive uploads are stored privately.

# PART 17 — MASTER IMPLEMENTATION INSTRUCTIONS

Build a modern, production-minded, responsive healthcare technology
platform called **MobiCare AI**.

MobiCare AI is an intelligent healthcare access, discovery and
navigation platform initially designed for Rwanda, with the potential to
expand across Africa.

The application should help users:

- Discover healthcare facilities.
- Understand insurance-compatible options.
- Compare available healthcare service costs.
- Find medicines.
- Request collection or delivery.
- Request appointments.
- Understand medical laboratory reports using AI.

## Product experience requirements

The application must feel like one connected healthcare ecosystem, not
multiple disconnected features.

The AI Healthcare Navigator is the central interaction layer. Users
should be able to describe their needs naturally and receive relevant
results from the platform’s actual database.

For example, when someone asks to find a hospital that accepts their
insurance, the application should identify the requested healthcare
service, retrieve appropriate facilities, filter them using verified
insurance-network information and display relevant options.

When someone uploads a laboratory report, the application should extract
and organise the information and provide a plain-language explanation,
without diagnosis or treatment recommendations.

## Design requirements

- Premium, modern digital-health interface.
- Mobile-first responsive design.
- Clean white and soft-neutral backgrounds.
- Deep healthcare green as the primary colour.
- Restrained blue accents.
- Clear typography.
- Consistent icons.
- Rounded but restrained interface elements.
- High readability.
- Professional healthcare dashboard.
- Accessible navigation.
- Avoid excessive gradients, glow effects and decorative animations.

## Application structure

Build the following, prioritising the MVP:

1.  Landing page.
2.  Authentication.
3.  User onboarding.
4.  User dashboard.
5.  AI Healthcare Navigator.
6.  Healthcare facility discovery.
7.  Facility details.
8.  Insurance management.
9.  Insurance-compatible facility discovery.
10. Medicine discovery.
11. Pharmacy details.
12. Medicine request and delivery interface.
13. AI medical report scanner.
14. Report results and history.
15. Appointment requests.
16. User profile.
17. Administrative dashboard.

## Technical requirements

Use React, TypeScript and Tailwind CSS through Lovable where
appropriate.

Use Supabase for: - Authentication. - PostgreSQL database. - File
storage. - Backend functionality. - Row Level Security.

Integrate Claude through secure server-side functionality for: -
Natural-language healthcare navigation. - Intent classification. -
Report explanations. - Structured response generation.

Use a separate document extraction workflow for OCR where necessary.

Never expose secret API keys in the frontend.

## Functional requirements

- All navigation must work.
- Search and filtering must operate on database records, not hardcoded
  result text.
- Insurance filtering must use stored provider relationships.
- Facility profiles must display available information.
- AI must retrieve information from the application database through
  controlled backend functions.
- Report uploads must have processing, success and error states.
- Medical reports must be stored privately.
- Appointment requests must have clear statuses.
- Medicine requests must have clear statuses.
- User data must be protected.
- Use fictional seed records for the Fixathon demonstration.
- Clearly identify unverified or demonstration information.

## Development sequence

Build in logical stages:

1.  Inspect the existing codebase and report its current structure.
2.  Establish the design system and application structure.
3.  Implement authentication and database foundations.
4.  Build the central healthcare discovery workflow.
5.  Integrate insurance matching.
6.  Integrate the AI Navigator with real backend search functions.
7.  Implement the medical report scanner.
8.  Connect the user dashboard and service requests.
9.  Add administrative interfaces only to the extent time permits.
10. Test the end-to-end workflows, security boundaries and failure
    states.

Do not create isolated feature pages without working connections between
them. Prioritise a working end-to-end demonstration over an extensive
collection of unfinished features.

## Required engineering practices

- Use reusable components and clear module boundaries.
- Use TypeScript types for application data and API responses.
- Validate inputs on the server as well as the client.
- Handle loading, empty, error and success states.
- Keep API secrets server-side.
- Apply Row Level Security and test access boundaries.
- Do not trust AI-generated structured output without schema validation.
- Make uncertainty visible to the user.
- Keep demonstration data clearly separate from verified real-world
  data.
- Do not claim an integration is live unless it actually works.
- Document setup steps and required environment variables without
  including secret values.
- Before finishing, provide a concise summary of implemented features,
  known limitations, test results and next steps.

# PART 18 — FINAL PRODUCT DIRECTION

## What MobiCare AI should become

MobiCare should become a trusted digital gateway to healthcare services.
It should help people answer five important questions:

1.  Where can I get the healthcare service I need?
2.  Which facility can I access using my insurance?
3.  What will the service potentially cost?
4.  How can I obtain the medicine or healthcare service I need?
5.  How can I better understand the medical information I receive?

The platform connects these questions into one intelligent experience.

## Core differentiator

MobiCare is not simply a hospital directory, pharmacy application or AI
medical chatbot. It combines healthcare discovery, affordability
intelligence, medicine access and medical information understanding into
a connected platform.

**We are building a system that helps people move from healthcare need
to healthcare access.**

## Fixathon objective

By the end of the Kigali Fixathon, the team aims to demonstrate a
working MobiCare prototype that can:

- Understand a user’s healthcare request.
- Identify relevant healthcare facilities.
- Match facilities against insurance information.
- Present available service and cost information.
- Process a sample laboratory report.
- Help users take the next step towards accessing healthcare.

The longer-term ambition is to validate the platform in Rwanda and
develop it into a scalable healthcare access solution for African
communities.

------------------------------------------------------------------------

**MOBICARE AI**  
*Healthcare, made easier to access.*  
**Kigali Fixathon 2026 \| Health Team 5**
