# JANASETU
## Advanced Voice-Directed Engineering Development Log
### Building a Hands-Free AI Personal Assistant Through Codex

**Development approach:** Voice-directed AI-assisted engineering  
**Development environment:** Codex  
**Architecture:** Modular frontend, backend, AI orchestration, tool execution and integration layers  
**Primary objective:** Develop a voice-first personal assistant capable of understanding, planning, executing and verifying real-world digital tasks.

---

# DEVELOPMENT STAGE 01
## Product Architecture and Technical Foundation

### Prompt 01 — Establishing the System-Level Product Architecture

"I want to engineer JANASETU as a voice-first, general-purpose AI personal assistant. This should not be a conventional chatbot with speech synthesis added to it. I want a system that can interpret natural-language instructions, maintain conversational context, decompose complex requests into executable tasks, interact with external tools and devices, manage permissions and verify the outcomes of its actions.

Begin by designing the overall system architecture. Separate the frontend interaction layer, speech processing layer, AI orchestration layer, task planning engine, tool registry, policy enforcement layer, execution engine, device communication layer and external service integration layer.

Define the responsibilities and boundaries of each component, the communication contracts between them and how they should evolve independently. Evaluate whether the existing architecture can accommodate this vision without a complete rewrite. Identify potential bottlenecks, security boundaries, coupling problems and scalability concerns before making architectural changes.

I want the architecture to be extensible, maintainable and implementation-oriented rather than unnecessarily overengineered."

### Prompt 02 — Architecture Assessment and Repository Analysis

"Perform a comprehensive architectural assessment of the existing repository. Inspect the frontend, backend, API endpoints, AI provider abstraction, speech functionality, state management, existing services, dependencies, testing infrastructure and deployment configuration.

Identify architectural inconsistencies, duplicated logic, tightly coupled components, missing abstractions, unreliable fallback behavior and potential security vulnerabilities. Trace the existing request flow from user input through AI processing to the frontend response.

Prepare a component-level assessment identifying what should be retained, refactored, extended, replaced or newly introduced. Do not remove working functionality merely because a different implementation is possible. Prioritize improvements based on architectural significance, implementation risk and their contribution to the JANASETU vision."

---

# DEVELOPMENT STAGE 02
## Voice Interaction and Conversational Infrastructure

### Prompt 03 — Engineering the Voice Interaction Pipeline

"Design and implement a modular voice interaction pipeline for JANASETU. Separate microphone acquisition, audio capture, voice activity detection, speech recognition, utterance processing, conversational orchestration and text-to-speech output.

Establish a clean state-management model for listening, recording, processing, responding, interrupted, idle and error states. Avoid race conditions between incoming audio, AI processing and speech playback. Implement appropriate asynchronous handling, cancellation mechanisms and cleanup of audio resources.

Evaluate the limitations of browser-native speech recognition and synthesis. Where necessary, introduce service abstractions so that speech providers can be replaced without rewriting the conversational interface.

Implement robust handling for microphone permission failures, recognition timeouts, network failures, incomplete transcriptions and unavailable speech services. Ensure the interface reflects actual voice pipeline states."

### Prompt 04 — Designing Hands-Free Wake-Word Activation

"Architect the wake-word activation subsystem for JANASETU around a configurable wake phrase such as Hey Janasetu. Investigate suitable wake-word detection technologies and their deployment requirements.

Design the activation pipeline so that wake-word detection, speech capture, command recognition and conversational processing remain distinct components. Consider continuous or low-power audio processing, device-local wake detection, background execution, microphone permission management, false activation handling, audio privacy and battery consumption.

Evaluate Windows and Android separately, including their operating-system constraints. Do not assume that a browser running in the foreground can provide unrestricted continuous listening. Identify which components require native application development, background services or platform-specific APIs.

Prepare an integration architecture that allows wake-word detection to be incorporated into the existing assistant without tightly coupling it to the AI provider or frontend."

### Prompt 05 — Streaming Voice Responses and Interruption Handling

"Improve JANASETU's voice response architecture so that conversational output can eventually be streamed rather than waiting for an entire AI response to finish before speech playback begins.

Investigate streaming AI responses, incremental text processing, sentence-level speech synthesis, audio buffering, playback synchronization and interruption handling. Design an asynchronous response pipeline that can support low-latency conversational interaction.

Implement cancellation and interruption semantics so that when the user interrupts the assistant, ongoing speech playback and cancellable processing are stopped appropriately. Ensure that interruption does not accidentally trigger duplicate actions or leave tasks in inconsistent states.

Measure response latency where possible and establish clear boundaries between the AI response stream, speech synthesis stream and task execution stream."

### Prompt 06 — Multilingual Voice and Language Processing

"Develop the multilingual interaction architecture for JANASETU. I want the assistant to support natural-language interaction across relevant Indian languages and English, including language detection, language-specific speech recognition, response generation and speech synthesis.

Separate language identification, transcription normalization, intent extraction and multilingual response generation. Preserve the user's intended meaning when speech recognition produces imperfect transcriptions. Handle mixed-language speech and code-switching where supported.

Design a configurable language pipeline that can select appropriate recognition and synthesis providers based on availability, language support and latency. Establish graceful fallback behavior when a language or voice is unsupported.

Avoid hardcoded language-specific command patterns wherever a generalized multilingual approach is feasible."

---

# DEVELOPMENT STAGE 03
## AI Orchestration and Task Intelligence

### Prompt 07 — Building the AI Orchestration Layer

"Implement a dedicated AI orchestration layer for JANASETU. Separate conversational reasoning from task execution, tool invocation and user-interface concerns.

Create a provider abstraction that supports configurable AI providers while maintaining consistent request and response contracts. Handle provider configuration, request validation, response normalization, timeouts, retry policies, rate limits and provider failure states.

Design the orchestration layer to support conversational context, structured task planning, tool selection and controlled execution. Ensure that provider failures are not silently converted into fabricated successful responses.

Define the interaction between the conversation service, task planner, tool registry, execution engine and policy enforcement layer. Make the orchestration architecture testable independently of external AI providers."

### Prompt 08 — Context Management and Conversation State

"Design a context management subsystem for JANASETU that maintains relevant conversational context without blindly forwarding the entire conversation history to the AI provider.

Implement bounded context management, message normalization, context selection and appropriate history limits. Separate temporary conversational context, active task context and persistent user preferences.

Ensure that active tasks retain the information necessary for continuation while unrelated historical conversation does not unnecessarily influence task execution.

Design the context architecture so that it can support interrupted workflows, follow-up commands, clarification requests and task continuation across sessions where appropriate.

Treat externally supplied content, retrieved documents and tool outputs as untrusted data. Ensure that context management does not allow untrusted content to override system policies or execution controls."

### Prompt 09 — Structured Intent Recognition and Task Classification

"Develop a structured intent recognition layer for JANASETU that can distinguish general conversation, information retrieval, actionable requests, multi-step workflows, clarification requirements and unsupported operations.

Implement a structured intent representation with relevant task attributes, target devices, entities, arguments, execution context and confidence or uncertainty indicators where appropriate.

Avoid relying exclusively on brittle keyword matching. Use the existing AI capabilities where suitable, but normalize model outputs into validated structured representations.

Implement appropriate clarification logic for ambiguous requests, missing parameters, conflicting instructions and requests that cannot be confidently mapped to available capabilities.

Ensure that intent classification remains separate from permission enforcement and execution."

### Prompt 10 — Task Decomposition and Planning Engine

"Implement a task planning engine capable of decomposing natural-language requests into structured task plans.

Represent plans as a sequence of defined operations, including dependencies, execution conditions, required capabilities, input arguments, approval requirements and expected outputs. Where useful, support task dependency graphs rather than assuming every task is strictly sequential.

Validate plans before execution. Identify missing parameters, unsupported operations, invalid dependencies and capability mismatches. Allow plans to be updated when the user provides additional information or changes their request.

Keep planning separate from execution. AI-generated plans must not be treated as authorization to perform actions. Every planned operation must pass through the appropriate validation and policy mechanisms before execution."

---

# DEVELOPMENT STAGE 04
## Tooling, Execution and Security Architecture

### Prompt 11 — Centralized Tool Registry and Contract Validation

"Implement a centralized, extensible tool registry for JANASETU. Define a consistent tool contract containing the tool identifier, description, strict input schema, capability requirements, execution interface, output schema and operational metadata.

Use schema validation to prevent malformed or unexpected arguments from reaching the executor. Reject unregistered tools, unsupported arguments and invalid payloads. Ensure that tool contracts are independent of the AI provider and frontend implementation.

Design the registry to accommodate desktop operations, Android actions, web integrations, document workflows, travel services, payment workflows and appointment services.

Avoid embedding tool-specific execution logic directly inside the conversational interface, planner or AI provider implementation."

### Prompt 12 — Policy Enforcement and Authorization Architecture

"Develop a centralized policy enforcement subsystem for JANASETU that evaluates every proposed action before execution.

The policy engine must validate tool permissions, device capabilities, execution scope, task parameters, risk classification and approval requirements. Implement clear policy outcomes, including permitted, approval-required, denied and unsupported.

Ensure that AI-generated instructions cannot bypass the policy engine. Revalidate permissions and execution conditions at the time of execution, not only during planning.

Define risk-based execution policies for read-only operations, reversible operations, sensitive operations and irreversible operations. Require explicit approval for financial transactions, bookings and other consequential actions.

Ensure that the policy engine is independently testable and that denied or unauthorized actions are recorded appropriately."

### Prompt 13 — Simulation-First Execution Framework

"Build a simulation-first execution framework for JANASETU that allows task planning and execution workflows to be tested without performing real operating-system actions or external transactions.

Implement a mock execution environment with simulated desktop and Android devices, registered capabilities and deterministic operation results. Support representative operations such as application launching, file searching, folder creation, document creation, system status retrieval and supported device actions.

Separate the mock executor from the real execution architecture through consistent interfaces. Make the execution mode explicit and ensure that simulated outcomes cannot be misrepresented as real-world outcomes.

Implement reproducible test scenarios for successful execution, invalid arguments, unsupported capabilities, device unavailability, permission denial, execution failure and cancellation."

### Prompt 14 — Task Lifecycle and State Machine

"Implement a robust task lifecycle management subsystem for JANASETU. Model task execution using explicit state transitions rather than loosely coupled status updates.

Define valid transitions between states such as awaiting approval, queued, running, completed, failed, partial, cancelled, expired and blocked. Enforce transition constraints and prevent invalid state changes.

Persist task metadata, execution outcomes, timestamps, relevant audit events and associated execution context. Implement idempotency controls where appropriate to reduce duplicate actions.

Ensure that task lifecycle operations are atomic where necessary and account for concurrent requests, cancellation, approval and execution failures.

Expose task state through well-defined API contracts and ensure that frontend state accurately reflects the backend task lifecycle."

### Prompt 15 — Secure Approval and Confirmation Workflow

"Implement a secure approval workflow for JANASETU. Approval must be associated with a specific task, validated execution plan, tool identifier, argument payload, target device and intended execution scope.

Use a secure approval-token design with appropriate expiry, one-time consumption and protection against replay. Where appropriate, store token hashes rather than plaintext tokens and bind approvals to canonicalized task data.

Revalidate the task and execution policy before consuming an approval and before initiating the action. Prevent approval from being reused for another task or altered execution payload.

Implement approval, denial, expiration and cancellation handling. Ensure that the frontend presents the actual proposed action and that the user is not approving an ambiguous or hidden operation.

Treat financial and other irreversible operations as higher-risk workflows requiring appropriate confirmation and verification."

### Prompt 16 — Execution Verification and Recovery

"Develop an execution verification and recovery architecture for JANASETU. The assistant must distinguish task initiation, execution completion and verified success.

Implement verification contracts for tools so that each operation can return execution status, structured output, verification status and failure information.

Where appropriate, support retry policies, timeout handling, cancellation, partial completion and recovery of interrupted tasks. Prevent blind retries of operations that could create duplicate payments, bookings or other consequential outcomes.

If verification cannot establish the outcome, the assistant must report the uncertainty rather than claiming success.

Design recovery workflows that allow the user to understand the failure, resume an eligible task or initiate a new task safely."

---

# DEVELOPMENT STAGE 05
## Device Integration

### Prompt 17 — Windows Agent Architecture

"Design and implement the Windows execution agent for JANASETU as a separate capability-controlled component rather than allowing the main AI backend unrestricted access to the operating system.

Establish a secure communication protocol between the assistant backend and the Windows agent. Define device identity, capability registration, command validation, execution acknowledgements, result reporting, timeout handling and connection lifecycle.

Implement progressively scoped Windows capabilities such as application launching, file discovery, document operations and supported system interactions. Use appropriate Windows APIs or controlled automation mechanisms.

Avoid unrestricted shell execution, arbitrary filesystem access and uncontrolled AI-generated commands. Apply least-privilege principles and ensure that execution permissions are enforced locally as well as centrally.

Provide an architecture that can support future task execution while maintaining a clear boundary between AI reasoning and operating-system access."

### Prompt 18 — Android Agent Architecture

"Develop the Android integration architecture for JANASETU. Evaluate the appropriate native Android mechanisms for application interaction, device operations, communication, background execution and supported automation.

Define a secure device communication protocol, device registration, capability discovery, task dispatch, execution acknowledgement, result reporting and connection management.

Consider Android permissions, accessibility restrictions, background service limitations, battery optimization, microphone restrictions and application security.

Implement only permitted and supported device operations. Ensure that the Android agent does not expose unrestricted access to the device and that the backend cannot bypass local execution permissions.

Keep the Android integration modular so that it can evolve independently of the desktop agent and main AI orchestration layer."

### Prompt 19 — Cross-Device Task Coordination

"Implement an architecture for coordinating JANASETU tasks across Windows, Android and backend-integrated services.

Develop device capability discovery, task routing, device availability handling, execution acknowledgements, task continuation and result synchronization. Define how the assistant selects an appropriate device based on the requested capability, permissions and availability.

Design task coordination so that multi-device workflows can be managed without coupling the task planner to a specific device implementation.

Handle device disconnection, delayed execution, duplicate messages, failed operations and task cancellation appropriately.

Ensure that cross-device communication is authenticated, authorized and auditable."

---

# DEVELOPMENT STAGE 06
## Real-World Integration Architecture

### Prompt 20 — Extensible Service Integration Framework

"Develop a modular service integration framework for JANASETU that allows external services to be integrated through standardized contracts.

Define integration interfaces for authentication, request validation, API communication, error normalization, rate limiting, response parsing, execution verification and service availability.

Prefer official APIs and authorized integrations wherever possible. Avoid brittle automation when a supported API or integration mechanism is available.

Separate service-specific logic from the core task planner, policy engine and execution lifecycle. Design integrations so that each can be independently tested, simulated and enabled or disabled.

Investigate actual API availability and authorization requirements before claiming an integration can be implemented."

### Prompt 21 — Electricity Bill and Payment Workflow

"Design an end-to-end electricity bill workflow for JANASETU. The assistant should be able to identify the appropriate service provider, retrieve or obtain the necessary connection information, check billing details through a supported integration, present the amount and due date and prepare a payment workflow.

Separate bill retrieval, payment preparation, payment authorization, transaction execution and transaction verification.

Do not store payment credentials insecurely. Do not initiate a payment without the required confirmation and authorization. Handle payment failures, uncertain transaction outcomes, duplicate payment prevention and reconciliation where supported.

Build a simulated workflow first, followed by an authorized integration when an appropriate service and payment mechanism are available."

### Prompt 22 — Railway Search and Booking Workflow

"Implement the architecture for railway travel assistance within JANASETU. The workflow should support origin and destination identification, travel dates, passenger information, class preferences, train discovery, schedule comparison, availability retrieval and booking preparation.

Use supported and authorized travel integrations. Normalize train search results into structured data that can be compared and presented conversationally.

Implement clarification logic for missing journey information and passenger requirements. Separate search, selection, passenger information collection, booking preparation, booking authorization, transaction execution and ticket verification.

Require explicit confirmation before consequential booking operations. Handle unavailable services, booking failures, uncertain outcomes and duplicate booking prevention appropriately."

### Prompt 23 — Doctor Discovery and Appointment Booking

"Develop a healthcare appointment integration architecture for JANASETU. Support doctor discovery, specialty selection, location-based search, appointment availability, booking preparation, rescheduling and cancellation where supported.

Implement structured provider and appointment representations. Normalize appointment information from authorized integrations and present relevant options conversationally.

Separate provider discovery, appointment selection, user information collection, booking preparation, authorization and booking verification.

Respect sensitive health information and minimize the collection and storage of unnecessary data. Do not assume that a provider's listing confirms an available appointment. Verify appointment outcomes through the actual integration."

---

# DEVELOPMENT STAGE 07
## Frontend, API and Developer Experience

### Prompt 24 — Conversational Task Interface

"Refine the JANASETU frontend into a voice-first task-oriented assistant interface. Integrate conversation state, task proposals, approval workflows, task progress, execution results and verification status.

Develop reusable UI components for task cards, approval controls, execution status, clarification prompts, device indicators and result summaries.

Ensure that the UI is driven by actual backend state rather than optimistic success indicators. Handle pending, approved, executing, completed, failed, blocked and cancelled tasks consistently.

Maintain responsive layouts, accessibility and keyboard interaction while keeping voice interaction as the primary experience.

Avoid duplicating backend execution logic in the frontend."

### Prompt 25 — API Contract and Backend Integration

"Review and standardize the JANASETU backend API contracts. Ensure that conversation, planner, task, tool, device and integration endpoints use consistent schemas, response structures, validation rules and error handling.

Implement appropriate request validation, structured error responses, API documentation and versioning considerations. Ensure that frontend services use a centralized API client rather than scattered direct requests.

Evaluate authentication, authorization, rate limiting, request timeouts, idempotency and deployment security.

Document the API contracts and ensure that backend and frontend integration tests validate actual request and response behavior."

### Prompt 26 — Persistence and Data Management

"Review JANASETU's persistence architecture and identify the data that must be stored for tasks, audit events, device registrations, conversation context, user preferences and integration configuration.

Design appropriate data models, indexes, migrations, retention policies and transaction boundaries.

Evaluate the existing SQLite implementation against the prototype's requirements. Avoid prematurely introducing complex infrastructure unless the architecture or deployment requirements justify it.

Separate transient task context from durable data. Ensure that sensitive information is not unnecessarily persisted and that data access is appropriately scoped.

Implement migrations and persistence tests so that schema changes can be applied safely."

---

# DEVELOPMENT STAGE 08
## Quality, Reliability and Security

### Prompt 27 — Comprehensive Test Strategy

"Develop a comprehensive test strategy for JANASETU covering unit tests, API tests, integration tests, frontend tests, task lifecycle tests, policy tests and end-to-end workflows.

Prioritize tests for task planning, argument validation, authorization, approval handling, idempotency, execution verification, cancellation, failure recovery and provider failure behavior.

Use mock AI providers, simulated devices and deterministic service fixtures where appropriate. Ensure that tests do not accidentally execute real device actions, perform financial transactions or interact with external booking services.

Identify untested components and critical failure paths. Establish a repeatable testing workflow and verify that the existing test suite remains functional after changes."

### Prompt 28 — Security Review and Threat Modeling

"Perform a security threat-modeling review of JANASETU. Evaluate the AI orchestration layer, tool registry, execution engine, device communication, approval workflow, external integrations, authentication, persistence and frontend.

Investigate prompt injection, untrusted tool outputs, privilege escalation, unauthorized execution, approval replay, duplicate actions, credential exposure, insecure communication, data leakage and arbitrary command execution.

Identify trust boundaries and attack surfaces. Recommend and implement prioritized security controls.

Ensure that AI-generated instructions are never treated as trusted execution authority. Validate inputs, enforce least privilege, protect sensitive data and record relevant security events.

Document the threat model, mitigations and remaining risks."

### Prompt 29 — Observability and Operational Diagnostics

"Implement an observability architecture for JANASETU that allows us to diagnose failures across the conversation, planner, task execution, device communication and service integrations.

Introduce structured logs, task correlation identifiers, execution event tracking, error classification and appropriate performance metrics.

Track relevant operational measurements such as speech processing latency, AI provider latency, planning latency, tool execution duration, task completion rates and failure categories where appropriate.

Avoid logging credentials, sensitive personal data, payment information or unnecessary conversation content.

Ensure that diagnostic information can be used to identify failure patterns without compromising user privacy."

### Prompt 30 — Failure Recovery and Resilience

"Conduct a resilience review of JANASETU. Evaluate how the system behaves when AI providers fail, speech recognition is unavailable, devices disconnect, external integrations time out, tasks are interrupted, approvals expire or execution results are uncertain.

Implement appropriate timeout handling, cancellation, retry policies, backoff, error classification and recovery workflows.

Ensure that retries are safe and that consequential operations are not repeated blindly. Distinguish recoverable failures, permanent failures and uncertain execution outcomes.

Maintain task consistency and prevent the frontend from presenting inaccurate execution status.

Test failure scenarios using deterministic simulations."

---

# DEVELOPMENT STAGE 09
## Final Engineering Validation

### Prompt 31 — End-to-End Prototype Validation

"Conduct an end-to-end technical validation of JANASETU.

Validate the voice interaction pipeline, conversation flow, intent recognition, planner, tool registry, policy enforcement, simulated devices, task lifecycle, approval workflow, execution verification and frontend integration.

Execute representative scenarios covering simple information requests, task requests, multi-step planning, clarification, approval, denial, cancellation, simulated execution, execution failure and recovery.

Identify inconsistencies between planned functionality, implemented functionality and verified functionality.

Fix critical issues, run the relevant test suites and document the results. Do not claim functionality is operational unless the actual implementation and verification support that claim."

### Prompt 32 — Prototype Documentation and Delivery

"Prepare JANASETU for technical demonstration and continued development.

Review the repository structure, installation instructions, environment configuration, dependency management, API documentation, development workflow, test instructions and architecture documentation.

Document the implemented capabilities, simulation-only functionality, incomplete integrations, platform limitations, known issues and next development priorities.

Ensure that a developer can install, configure, run and test the prototype using the documented instructions.

Prepare a technically accurate project summary that reflects the actual implementation rather than the intended future product."

---

# DEVELOPMENT PRINCIPLES

JANASETU is being developed around a progressive engineering approach:

- Modular architecture rather than a monolithic assistant.
- Voice-first interaction rather than voice as an optional decoration.
- Structured reasoning and task planning rather than direct AI-generated execution.
- Centralized tool registration and validation.
- Capability-based execution.
- Policy-enforced permissions.
- Simulation-first testing.
- Explicit approval for consequential actions.
- Verified outcomes rather than optimistic success claims.
- Authorized external integrations.
- Cross-device extensibility.
- Context-aware conversation.
- Privacy-conscious persistence.
- Test-driven reliability improvements.
- Incremental development without unnecessary rewrites.

## PRODUCT VISION

JANASETU is intended to evolve into a hands-free, voice-first AI personal assistant that can understand everyday natural-language requests, reason about the user's needs, coordinate permitted operations across devices and services, execute tasks reliably and verify the outcomes through natural conversation.

**Understand. Think. Plan. Act. Verify. Respond.**