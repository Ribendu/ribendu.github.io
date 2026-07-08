// ITIL 4 Foundation study data: question bank, flashcards, study notes.
// Question format: { t: topic, q: question, o: [4 options], a: correctIndex, e: explanation }

const TOPICS = {
  concepts: "Key Concepts of Service Management",
  principles: "The 7 Guiding Principles",
  dimensions: "The 4 Dimensions of Service Management",
  svs: "Service Value System & Value Chain",
  ci: "Continual Improvement",
  practices: "ITIL Management Practices"
};

const QUESTIONS = [
  // ===== KEY CONCEPTS =====
  {
    t: "concepts",
    q: "What is the definition of a service?",
    o: [
      "A means of enabling value co-creation by facilitating outcomes that customers want to achieve, without the customer having to manage specific costs and risks",
      "A set of specialized organizational capabilities for enabling value for customers",
      "A configuration of an organization's resources designed to offer value for a consumer",
      "A formal description of one or more offerings designed to address the needs of a target consumer group"
    ],
    a: 0,
    e: "This is the official ITIL 4 definition of a service. Option 2 defines 'service management', option 3 defines a 'product', and option 4 defines a 'service offering'."
  },
  {
    t: "concepts",
    q: "What is the definition of service management?",
    o: [
      "A set of specialized organizational capabilities for enabling value for customers in the form of services",
      "A means of enabling value co-creation by facilitating outcomes",
      "The management of all IT infrastructure within an organization",
      "A model showing how components and activities work together to facilitate value creation"
    ],
    a: 0,
    e: "Service management is defined as 'a set of specialized organizational capabilities for enabling value for customers in the form of services'. Option 4 describes the Service Value System (SVS)."
  },
  {
    t: "concepts",
    q: "Which stakeholder defines the requirements for a service and takes responsibility for the outcomes of service consumption?",
    o: ["Customer", "User", "Sponsor", "Supplier"],
    a: 0,
    e: "The customer defines requirements and takes responsibility for outcomes. The user uses the service, and the sponsor authorizes the budget for service consumption."
  },
  {
    t: "concepts",
    q: "Which role authorizes the budget for service consumption?",
    o: ["Sponsor", "Customer", "User", "Service provider"],
    a: 0,
    e: "The sponsor is the role that authorizes budget for service consumption. Remember: customer = defines requirements, user = uses the service, sponsor = pays."
  },
  {
    t: "concepts",
    q: "What is the definition of value in ITIL 4?",
    o: [
      "The perceived benefits, usefulness, and importance of something",
      "The amount of money a customer pays for a service",
      "The functionality offered by a product or service",
      "A tangible or intangible deliverable of an activity"
    ],
    a: 0,
    e: "Value is 'the perceived benefits, usefulness, and importance of something'. Value is subjective — it is perceived by the stakeholders, and it is co-created between provider and consumer."
  },
  {
    t: "concepts",
    q: "What is an output?",
    o: [
      "A tangible or intangible deliverable of an activity",
      "A result for a stakeholder enabled by one or more deliverables",
      "The functionality of a service",
      "A possible event that could cause harm or loss"
    ],
    a: 0,
    e: "An output is a tangible or intangible deliverable of an activity. An outcome is a RESULT for a stakeholder enabled by one or more outputs. Example: a wedding photographer's output is the photo album; the outcome is preserved memories."
  },
  {
    t: "concepts",
    q: "What is an outcome?",
    o: [
      "A result for a stakeholder enabled by one or more outputs",
      "A tangible deliverable of an activity",
      "Something that must always be produced by the service provider alone",
      "A configuration of resources designed to offer value"
    ],
    a: 0,
    e: "An outcome is 'a result for a stakeholder enabled by one or more outputs'. Services facilitate outcomes that consumers want to achieve."
  },
  {
    t: "concepts",
    q: "What is the definition of utility?",
    o: [
      "The functionality offered by a product or service to meet a particular need",
      "Assurance that a product or service will meet agreed requirements",
      "The perceived benefits and importance of something",
      "The total cost of delivering a service"
    ],
    a: 0,
    e: "Utility is 'the functionality offered by a product or service to meet a particular need' — what the service does, or 'fit for purpose'. Warranty is how the service performs, or 'fit for use'."
  },
  {
    t: "concepts",
    q: "What is the definition of warranty?",
    o: [
      "Assurance that a product or service will meet agreed requirements",
      "The functionality offered by a product or service",
      "A guarantee of refund if a service fails",
      "The perceived usefulness of a service"
    ],
    a: 0,
    e: "Warranty is 'assurance that a product or service will meet agreed requirements' — how the service performs, or 'fit for use'. It typically addresses availability, capacity, security, and continuity."
  },
  {
    t: "concepts",
    q: "Which of these is typically addressed by warranty?",
    o: [
      "Availability, capacity, security and continuity",
      "Features and functions of the service",
      "What the service does",
      "The price of the service offering"
    ],
    a: 0,
    e: "Warranty (fit for use) relates to how a service performs: its availability, capacity, levels of security, and continuity. Utility (fit for purpose) relates to what the service does."
  },
  {
    t: "concepts",
    q: "What is a product?",
    o: [
      "A configuration of an organization's resources designed to offer value for a consumer",
      "A formal description of one or more services",
      "Any financially valuable component",
      "A means of enabling value co-creation"
    ],
    a: 0,
    e: "A product is 'a configuration of an organization's resources designed to offer value for a consumer'. A service offering is a formal description of one or more services."
  },
  {
    t: "concepts",
    q: "A service offering may include goods, access to resources, and what else?",
    o: ["Service actions", "Guiding principles", "Configuration items", "Value streams"],
    a: 0,
    e: "A service offering is a formal description of one or more services designed to address the needs of a target consumer group. It may include goods (e.g. a phone), access to resources (e.g. a network), and service actions (e.g. user support)."
  },
  {
    t: "concepts",
    q: "What is the definition of risk?",
    o: [
      "A possible event that could cause harm or loss, or make it more difficult to achieve objectives",
      "An unplanned interruption to a service",
      "A cause, or potential cause, of one or more incidents",
      "Any change of state that has significance for the management of a service"
    ],
    a: 0,
    e: "Risk is 'a possible event that could cause harm or loss, or make it more difficult to achieve objectives'. It can also be defined as uncertainty of outcome — used to measure positive as well as negative outcomes."
  },
  {
    t: "concepts",
    q: "Which of the following is a benefit for the consumer in a service relationship?",
    o: [
      "Costs removed from the consumer",
      "Costs imposed on the consumer",
      "Risks the provider must manage internally",
      "Outputs delivered to the provider"
    ],
    a: 0,
    e: "Services remove certain costs and risks from consumers (e.g. cost of maintaining servers), but consuming a service also imposes some costs (e.g. subscription fees, staff training). Both sides of costs and risks must be considered when evaluating value."
  },
  {
    t: "concepts",
    q: "What are the three components of a service relationship?",
    o: [
      "Service provision, service consumption, and service relationship management",
      "Plan, build, and run",
      "Engage, deliver, and support",
      "Utility, warranty, and value"
    ],
    a: 0,
    e: "A service relationship includes service provision (activities performed by the provider), service consumption (activities performed by the consumer), and service relationship management (joint activities to ensure continual value co-creation)."
  },
  {
    t: "concepts",
    q: "What is an organization, according to ITIL 4?",
    o: [
      "A person or a group of people that has its own functions with responsibilities, authorities, and relationships to achieve its objectives",
      "A legally registered company only",
      "A group of IT professionals delivering services",
      "A team within the service provider"
    ],
    a: 0,
    e: "An organization is 'a person or a group of people that has its own functions with responsibilities, authorities, and relationships to achieve its objectives'. It can vary from a single person to a large enterprise."
  },
  {
    t: "concepts",
    q: "Why is value co-created?",
    o: [
      "Because value is realized through an active collaboration between providers and consumers",
      "Because service providers alone define what value is",
      "Because consumers deliver services to providers",
      "Because value only exists in written agreements"
    ],
    a: 0,
    e: "ITIL 4 emphasizes that value is co-created through active collaboration between providers and consumers (and other stakeholders). Providers do not simply 'deliver' value in a one-way transaction."
  },

  // ===== GUIDING PRINCIPLES =====
  {
    t: "principles",
    q: "What is a guiding principle?",
    o: [
      "A recommendation that guides an organization in all circumstances",
      "A mandatory rule that must always be followed",
      "A documented agreement between provider and customer",
      "A set of steps for completing a process"
    ],
    a: 0,
    e: "A guiding principle is 'a recommendation that guides an organization in all circumstances, regardless of changes in its goals, strategies, type of work, or management structure'. They are recommendations, not mandatory rules."
  },
  {
    t: "principles",
    q: "How many guiding principles are there in ITIL 4?",
    o: ["7", "4", "5", "9"],
    a: 0,
    e: "There are 7 guiding principles: Focus on value; Start where you are; Progress iteratively with feedback; Collaborate and promote visibility; Think and work holistically; Keep it simple and practical; Optimize and automate."
  },
  {
    t: "principles",
    q: "Which guiding principle recommends that everything an organization does should map, directly or indirectly, to value for stakeholders?",
    o: ["Focus on value", "Start where you are", "Keep it simple and practical", "Think and work holistically"],
    a: 0,
    e: "'Focus on value' means all activities should link back to value for the organization, its customers, and other stakeholders. It includes understanding the customer experience (CX) and user experience (UX)."
  },
  {
    t: "principles",
    q: "Which guiding principle recommends assessing the current state and deciding what can be reused, instead of starting from scratch?",
    o: ["Start where you are", "Focus on value", "Progress iteratively with feedback", "Optimize and automate"],
    a: 0,
    e: "'Start where you are' warns against building something new without considering what is already available. The current state should be investigated and observed directly (measured) to make sure it is fully understood."
  },
  {
    t: "principles",
    q: "Which guiding principle recommends organizing work into smaller, manageable sections that can be executed and completed in a timely manner?",
    o: ["Progress iteratively with feedback", "Keep it simple and practical", "Start where you are", "Collaborate and promote visibility"],
    a: 0,
    e: "'Progress iteratively with feedback' recommends working in smaller iterations with feedback loops before, throughout, and after each iteration. This gives flexibility, faster responses, and the ability to discover and respond to failure earlier. Minimum viable products (MVPs) support this principle."
  },
  {
    t: "principles",
    q: "Which guiding principle recommends working together across boundaries to produce results with greater buy-in?",
    o: ["Collaborate and promote visibility", "Think and work holistically", "Focus on value", "Progress iteratively with feedback"],
    a: 0,
    e: "'Collaborate and promote visibility' recommends removing silos, involving the right people in the correct roles, and making work (and its progress) visible — for example, hidden work and poor communication cause bottlenecks and waste."
  },
  {
    t: "principles",
    q: "Which guiding principle states that no service, practice, process, department, or supplier stands alone?",
    o: ["Think and work holistically", "Keep it simple and practical", "Collaborate and promote visibility", "Start where you are"],
    a: 0,
    e: "'Think and work holistically' recommends taking an end-to-end view: the outputs the organization delivers suffer unless it works in an integrated way, coordinating all four dimensions and all activities."
  },
  {
    t: "principles",
    q: "Which guiding principle recommends using the minimum number of steps necessary to accomplish an objective?",
    o: ["Keep it simple and practical", "Optimize and automate", "Focus on value", "Progress iteratively with feedback"],
    a: 0,
    e: "'Keep it simple and practical' recommends outcome-based thinking, eliminating processes or steps that produce no value, and using the minimum number of steps to accomplish objectives. If a process, service, action, or metric provides no value, eliminate it."
  },
  {
    t: "principles",
    q: "Which guiding principle recommends that resources of all types, particularly human resources, should be used to their best effect?",
    o: ["Optimize and automate", "Keep it simple and practical", "Start where you are", "Focus on value"],
    a: 0,
    e: "'Optimize and automate' recommends eliminating anything that is truly wasteful and using technology for frequent and repetitive tasks — freeing human intervention for the activities where it truly contributes value. Optimize FIRST, then automate."
  },
  {
    t: "principles",
    q: "According to the 'optimize and automate' principle, what should happen before an activity is automated?",
    o: [
      "The activity should be optimized to whatever degree is possible and reasonable",
      "The activity should be documented in the service catalogue",
      "A new supplier should be contracted",
      "The activity should be automated immediately to save time"
    ],
    a: 0,
    e: "Automating an inefficient activity just makes the inefficiency happen faster. Optimize first — simplify and improve the activity — and only then automate."
  },
  {
    t: "principles",
    q: "How should the guiding principles be applied?",
    o: [
      "Organizations should consider which principles are relevant to each specific situation",
      "All principles must be applied equally to every initiative",
      "Only one principle should be selected per project",
      "The principles only apply to IT departments"
    ],
    a: 0,
    e: "Organizations should not use just one or two of the principles, but should consider the relevance of each of them and how they apply together. Not all principles will be critical in every situation, but they should all be reviewed."
  },
  {
    t: "principles",
    q: "Which guiding principle is MOST concerned with customer experience (CX) and user experience (UX)?",
    o: ["Focus on value", "Collaborate and promote visibility", "Optimize and automate", "Start where you are"],
    a: 0,
    e: "'Focus on value' includes understanding the experience the service consumer has — customer experience and user experience — because these are a key part of the value perceived."
  },
  {
    t: "principles",
    q: "Which guiding principle recommends collecting data before deciding what to reuse from existing processes and services?",
    o: ["Start where you are", "Keep it simple and practical", "Think and work holistically", "Focus on value"],
    a: 0,
    e: "'Start where you are' recommends measuring and observing the current state directly to obtain accurate data, rather than relying on reports or assumptions, before deciding what can be reused."
  },
  {
    t: "principles",
    q: "A team is designing a new process and wants to reduce the risk of building the wrong thing. They release a minimum viable product to get early input from users. Which guiding principle are they applying?",
    o: ["Progress iteratively with feedback", "Optimize and automate", "Think and work holistically", "Keep it simple and practical"],
    a: 0,
    e: "Working in small increments and using feedback loops (like releasing an MVP to gather user input) is the essence of 'progress iteratively with feedback'."
  },
  {
    t: "principles",
    q: "Improving the visibility of work in progress and avoiding 'hidden agendas' relates to which guiding principle?",
    o: ["Collaborate and promote visibility", "Focus on value", "Start where you are", "Keep it simple and practical"],
    a: 0,
    e: "'Collaborate and promote visibility' stresses transparency: insufficient visibility of work leads to poor decision-making, and collaboration reduces hidden agendas and information silos."
  },

  // ===== FOUR DIMENSIONS =====
  {
    t: "dimensions",
    q: "What are the four dimensions of service management?",
    o: [
      "Organizations and people; Information and technology; Partners and suppliers; Value streams and processes",
      "Plan; Improve; Engage; Deliver and support",
      "Focus on value; Start where you are; Optimize; Automate",
      "Utility; Warranty; Cost; Risk"
    ],
    a: 0,
    e: "The four dimensions are: (1) Organizations and people, (2) Information and technology, (3) Partners and suppliers, (4) Value streams and processes. They apply to the entire SVS and to every service."
  },
  {
    t: "dimensions",
    q: "Which dimension includes roles and responsibilities, organizational structure, culture, and required staffing and competencies?",
    o: ["Organizations and people", "Information and technology", "Partners and suppliers", "Value streams and processes"],
    a: 0,
    e: "'Organizations and people' covers organizational structures, roles and responsibilities, culture, leadership, and the skills and competencies of people."
  },
  {
    t: "dimensions",
    q: "Which dimension includes the knowledge and technologies needed for the management of services?",
    o: ["Information and technology", "Organizations and people", "Partners and suppliers", "Value streams and processes"],
    a: 0,
    e: "'Information and technology' includes the information and knowledge necessary for the management of services, as well as the technologies required (e.g. workflow tools, knowledge bases, AI, cloud). It also covers information security and compliance considerations."
  },
  {
    t: "dimensions",
    q: "Which dimension considers an organization's relationships with other organizations involved in the design, development, deployment, and delivery of services?",
    o: ["Partners and suppliers", "Organizations and people", "Information and technology", "Value streams and processes"],
    a: 0,
    e: "'Partners and suppliers' encompasses the relationships an organization has with other organizations that contribute to its services — including contracts, agreements, and service integration strategy."
  },
  {
    t: "dimensions",
    q: "Which dimension focuses on how the various parts of the organization work in an integrated and coordinated way to enable value creation?",
    o: ["Value streams and processes", "Partners and suppliers", "Organizations and people", "Information and technology"],
    a: 0,
    e: "'Value streams and processes' defines the activities, workflows, controls, and procedures needed to achieve agreed objectives — how work actually gets done end to end."
  },
  {
    t: "dimensions",
    q: "What is a value stream?",
    o: [
      "A series of steps an organization undertakes to create and deliver products and services to consumers",
      "A set of interrelated activities that transform inputs into outputs",
      "A description of services designed for a target consumer group",
      "A formal agreement about service levels"
    ],
    a: 0,
    e: "A value stream is 'a series of steps an organization undertakes to create and deliver products and services to consumers'. A process (option 2) is a set of interrelated or interacting activities that transform inputs into outputs."
  },
  {
    t: "dimensions",
    q: "Which external factors influence the four dimensions of service management?",
    o: [
      "Political, economic, social, technological, legal, and environmental (PESTLE) factors",
      "Only technological and legal factors",
      "Internal policies and procedures",
      "The service value chain activities"
    ],
    a: 0,
    e: "The four dimensions are influenced by external PESTLE factors: Political, Economic, Social, Technological, Legal, and Environmental. These are outside the organization's control but affect how services are managed."
  },
  {
    t: "dimensions",
    q: "Failing to address all four dimensions when managing a service can result in what?",
    o: [
      "Services that do not deliver expected value, or that cannot be delivered efficiently",
      "Automatic compliance with regulations",
      "Guaranteed reduction of costs",
      "Faster automation of processes"
    ],
    a: 0,
    e: "Neglecting any of the four dimensions can lead to undeliverable services or services that fail to meet expectations of quality or efficiency. All four must be addressed for a holistic approach."
  },
  {
    t: "dimensions",
    q: "A company is defining a service integration approach for managing multiple suppliers. Which dimension is MOST relevant?",
    o: ["Partners and suppliers", "Value streams and processes", "Organizations and people", "Information and technology"],
    a: 0,
    e: "Service integration and management (deciding how multiple suppliers are coordinated — whether internally or via an integrator) is a key concern of the 'partners and suppliers' dimension."
  },

  // ===== SVS & VALUE CHAIN =====
  {
    t: "svs",
    q: "What is the purpose of the service value system (SVS)?",
    o: [
      "To describe how all the components and activities of the organization work together as a system to enable value creation",
      "To define the steps for handling incidents",
      "To describe the organizational structure of the IT department",
      "To list all services provided to customers"
    ],
    a: 0,
    e: "The SVS describes how all the components and activities of the organization work together as a system to enable value creation. Its inputs are opportunity and demand, and its outcome is value."
  },
  {
    t: "svs",
    q: "What are the components of the service value system?",
    o: [
      "Guiding principles, governance, service value chain, practices, and continual improvement",
      "Plan, engage, improve, design, and deliver",
      "The four dimensions and PESTLE factors",
      "Incidents, problems, changes, and requests"
    ],
    a: 0,
    e: "The five components of the SVS are: guiding principles, governance, the service value chain, practices, and continual improvement. Opportunity/demand are the inputs, and value is the outcome."
  },
  {
    t: "svs",
    q: "What are the inputs to the service value system?",
    o: ["Opportunity and demand", "Value and outcomes", "Incidents and problems", "Goods and resources"],
    a: 0,
    e: "Opportunity (options or possibilities to add value for stakeholders) and demand (the need or desire for products and services from consumers) are the inputs to the SVS. Value is the outcome."
  },
  {
    t: "svs",
    q: "What is governance in the context of the SVS?",
    o: [
      "The means by which an organization is directed and controlled",
      "The process of handling user complaints",
      "The automation of repetitive activities",
      "A series of steps to create products and services"
    ],
    a: 0,
    e: "Governance is 'the means by which an organization is directed and controlled'. It is realized through the activities of evaluate, direct, and monitor, performed by the governing body."
  },
  {
    t: "svs",
    q: "Which three activities make up governance?",
    o: ["Evaluate, direct, monitor", "Plan, do, check", "Design, build, run", "Engage, deliver, support"],
    a: 0,
    e: "The governing body evaluates the organization (strategy, portfolios, relationships), directs it (strategy and policies), and monitors performance and compliance."
  },
  {
    t: "svs",
    q: "What is the biggest challenge the SVS is designed to address?",
    o: [
      "Organizational silos",
      "Lack of financial resources",
      "Insufficient technology",
      "Too many suppliers"
    ],
    a: 0,
    e: "A key purpose of the SVS is to enable the organization to work in a unified, flexible way. Organizational silos — teams working in isolation — are a major barrier the SVS helps to overcome."
  },
  {
    t: "svs",
    q: "What is the service value chain?",
    o: [
      "An operating model which outlines the six key activities required to respond to demand and facilitate value creation",
      "A list of all suppliers in the value stream",
      "The seven guiding principles applied in order",
      "The lifecycle of a configuration item"
    ],
    a: 0,
    e: "The service value chain is the central element of the SVS: an operating model outlining six key activities — plan, improve, engage, design & transition, obtain/build, and deliver & support — combined into value streams."
  },
  {
    t: "svs",
    q: "What are the six activities of the service value chain?",
    o: [
      "Plan; Improve; Engage; Design and transition; Obtain/build; Deliver and support",
      "Evaluate; Direct; Monitor; Plan; Build; Run",
      "Focus; Start; Progress; Collaborate; Think; Keep",
      "Identify; Log; Categorize; Prioritize; Resolve; Close"
    ],
    a: 0,
    e: "The six value chain activities are: Plan, Improve, Engage, Design and transition, Obtain/build, and Deliver and support. They combine in different sequences to form value streams."
  },
  {
    t: "svs",
    q: "Which value chain activity ensures a shared understanding of the vision, current status, and improvement direction for all four dimensions and all products and services?",
    o: ["Plan", "Improve", "Engage", "Design and transition"],
    a: 0,
    e: "'Plan' ensures a shared understanding of the vision, current status, and improvement direction for all four dimensions and all products and services across the organization."
  },
  {
    t: "svs",
    q: "Which value chain activity ensures continual improvement of products, services, and practices across all value chain activities and the four dimensions?",
    o: ["Improve", "Plan", "Deliver and support", "Obtain/build"],
    a: 0,
    e: "'Improve' is the value chain activity responsible for the continual improvement of products, services, and practices across all value chain activities and all four dimensions of service management."
  },
  {
    t: "svs",
    q: "Which value chain activity provides a good understanding of stakeholder needs, transparency, and good relationships with all stakeholders?",
    o: ["Engage", "Plan", "Design and transition", "Deliver and support"],
    a: 0,
    e: "'Engage' provides understanding of stakeholder needs, transparency, continual engagement, and good relationships with all stakeholders. It is the main interface with users, customers, and suppliers."
  },
  {
    t: "svs",
    q: "Which value chain activity ensures that products and services continually meet stakeholder expectations for quality, costs, and time-to-market?",
    o: ["Design and transition", "Obtain/build", "Engage", "Improve"],
    a: 0,
    e: "'Design and transition' ensures products and services continually meet stakeholder expectations for quality, costs, and time-to-market."
  },
  {
    t: "svs",
    q: "Which value chain activity ensures that service components are available when and where they are needed, and meet agreed specifications?",
    o: ["Obtain/build", "Deliver and support", "Design and transition", "Plan"],
    a: 0,
    e: "'Obtain/build' ensures that service components are available when and where they are needed, and that they meet agreed specifications."
  },
  {
    t: "svs",
    q: "Which value chain activity ensures that services are delivered and supported according to agreed specifications and stakeholders' expectations?",
    o: ["Deliver and support", "Obtain/build", "Engage", "Improve"],
    a: 0,
    e: "'Deliver and support' ensures services are delivered and supported according to agreed specifications and stakeholders' expectations. Incident resolution and request fulfilment largely happen here."
  },
  {
    t: "svs",
    q: "Value chain activities are combined in different sequences to form what?",
    o: ["Value streams", "Guiding principles", "Practices", "Service offerings"],
    a: 0,
    e: "To carry out a particular task or respond to a particular situation, organizations create value streams — specific combinations of value chain activities and practices."
  },
  {
    t: "svs",
    q: "What is a practice, according to ITIL 4?",
    o: [
      "A set of organizational resources designed for performing work or accomplishing an objective",
      "A series of steps to create and deliver services",
      "A mandatory procedure defined by the governing body",
      "A recommendation that guides an organization in all circumstances"
    ],
    a: 0,
    e: "A practice is 'a set of organizational resources designed for performing work or accomplishing an objective'. ITIL 4 includes 14 general management practices, 17 service management practices, and 3 technical management practices (34 total)."
  },

  // ===== CONTINUAL IMPROVEMENT =====
  {
    t: "ci",
    q: "How many steps are in the continual improvement model?",
    o: ["7", "5", "6", "4"],
    a: 0,
    e: "The continual improvement model has 7 steps: What is the vision? Where are we now? Where do we want to be? How do we get there? Take action; Did we get there? How do we keep the momentum going?"
  },
  {
    t: "ci",
    q: "What is the first step of the continual improvement model?",
    o: ["What is the vision?", "Where are we now?", "How do we get there?", "Take action"],
    a: 0,
    e: "The first step is 'What is the vision?' — each improvement initiative should support the organization's goals and objectives, translating the high-level vision into the specific context."
  },
  {
    t: "ci",
    q: "Which step of the continual improvement model includes performing a baseline assessment of the current state?",
    o: ["Where are we now?", "What is the vision?", "Did we get there?", "How do we get there?"],
    a: 0,
    e: "'Where are we now?' involves assessing the current state — a baseline assessment — so that improvement can later be measured against it. This aligns with the 'start where you are' principle."
  },
  {
    t: "ci",
    q: "Which step of the continual improvement model defines measurable targets for the improvement initiative?",
    o: ["Where do we want to be?", "What is the vision?", "Take action", "How do we keep the momentum going?"],
    a: 0,
    e: "'Where do we want to be?' defines the target state of the improvement: measurable objectives, often expressed as KPIs and critical success factors, following a gap analysis."
  },
  {
    t: "ci",
    q: "In which step of the continual improvement model is the improvement plan executed?",
    o: ["Take action", "How do we get there?", "Did we get there?", "Where do we want to be?"],
    a: 0,
    e: "'Take action' is where the improvement plan is executed. This can use waterfall or agile approaches, and measurement is important throughout to stay on track."
  },
  {
    t: "ci",
    q: "Which step of the continual improvement model checks whether the expected results were achieved?",
    o: ["Did we get there?", "Take action", "How do we keep the momentum going?", "Where are we now?"],
    a: 0,
    e: "'Did we get there?' evaluates whether the initiative achieved its objectives, comparing the new state against the baseline and the targets. If not, additional actions are taken."
  },
  {
    t: "ci",
    q: "What is the purpose of the continual improvement practice?",
    o: [
      "To align the organization's practices and services with changing business needs through the ongoing improvement of products, services, and practices",
      "To restore normal service operation as quickly as possible",
      "To maximize the number of successful changes",
      "To capture demand for incident resolution"
    ],
    a: 0,
    e: "The continual improvement practice aligns the organization's practices and services with changing business needs through the ongoing identification and improvement of services, service components, practices, or any element involved in the management of products and services."
  },
  {
    t: "ci",
    q: "What is used to track and manage improvement ideas from identification through to final action?",
    o: [
      "A continual improvement register (CIR)",
      "A configuration management database (CMDB)",
      "A known error database",
      "A service catalogue"
    ],
    a: 0,
    e: "A continual improvement register (CIR) is a database or structured document used to track and manage improvement ideas. Organizations may have more than one CIR, at different levels."
  },
  {
    t: "ci",
    q: "Who is responsible for continual improvement in an organization?",
    o: [
      "Everyone — it is everyone's responsibility, supported by leadership commitment",
      "Only the continual improvement team",
      "Only senior managers",
      "Only the service desk"
    ],
    a: 0,
    e: "Continual improvement is everyone's responsibility. Although there may be a dedicated team to coordinate efforts, everyone in the organization should contribute, and leaders must embed it in the culture."
  },

  // ===== PRACTICES =====
  {
    t: "practices",
    q: "What is the purpose of the incident management practice?",
    o: [
      "To minimize the negative impact of incidents by restoring normal service operation as quickly as possible",
      "To reduce the likelihood and impact of incidents by identifying their causes",
      "To maximize the number of successful service and product changes",
      "To handle all pre-defined, user-initiated service requests"
    ],
    a: 0,
    e: "Incident management aims to minimize the negative impact of incidents by restoring normal service operation as quickly as possible. Option 2 is problem management, option 3 is change enablement, option 4 is service request management."
  },
  {
    t: "practices",
    q: "What is an incident?",
    o: [
      "An unplanned interruption to a service or reduction in the quality of a service",
      "A cause, or potential cause, of one or more service failures",
      "Any change of state that has significance for the management of a service",
      "A planned interruption to a service"
    ],
    a: 0,
    e: "An incident is 'an unplanned interruption to a service or reduction in the quality of a service'. A problem is a cause (or potential cause) of one or more incidents."
  },
  {
    t: "practices",
    q: "How should incidents be prioritized?",
    o: [
      "Based on an agreed classification, to ensure incidents with the highest business impact are resolved first",
      "In the order in which they are logged",
      "Based on which user complains the loudest",
      "Always by the service desk manager personally"
    ],
    a: 0,
    e: "Incidents are prioritized based on agreed classification (typically impact and urgency) to ensure that incidents with the highest business impact are resolved first. Target resolution times are agreed, documented, and communicated."
  },
  {
    t: "practices",
    q: "Which technique is MOST useful when 'swarming' is applied to complex incidents?",
    o: [
      "Many different stakeholders working together initially, until it becomes clear which of them is best placed to continue",
      "Escalating every incident directly to suppliers",
      "Assigning all incidents to a single specialist",
      "Closing incidents without diagnosis to save time"
    ],
    a: 0,
    e: "Swarming involves many stakeholders working together initially on a complex incident until it becomes clear which of them is best placed to continue — an alternative to sequential escalation between separate teams."
  },
  {
    t: "practices",
    q: "What is the purpose of the problem management practice?",
    o: [
      "To reduce the likelihood and impact of incidents by identifying actual and potential causes of incidents, and managing workarounds and known errors",
      "To restore normal service operation as quickly as possible",
      "To systematically observe services and record changes of state",
      "To protect the information needed by the organization"
    ],
    a: 0,
    e: "Problem management reduces the likelihood and impact of incidents by identifying actual and potential causes of incidents, and managing workarounds and known errors."
  },
  {
    t: "practices",
    q: "What are the three phases of problem management?",
    o: [
      "Problem identification, problem control, error control",
      "Detection, diagnosis, resolution",
      "Log, categorize, close",
      "Identify, escalate, review"
    ],
    a: 0,
    e: "The three phases of problem management are: problem identification (identifying and logging problems), problem control (analysis, documenting workarounds and known errors), and error control (managing known errors and identifying permanent solutions)."
  },
  {
    t: "practices",
    q: "What is a problem?",
    o: [
      "A cause, or potential cause, of one or more incidents",
      "An unplanned interruption to a service",
      "An incident that has been resolved",
      "A change with a high risk of failure"
    ],
    a: 0,
    e: "A problem is 'a cause, or potential cause, of one or more incidents'. Problems are related to incidents but are managed differently: incidents have an impact on users or business processes and must be resolved quickly; problems are the causes of incidents and require investigation."
  },
  {
    t: "practices",
    q: "What is a known error?",
    o: [
      "A problem that has been analysed but has not been resolved",
      "An incident that keeps recurring",
      "A change that failed during implementation",
      "A workaround that no longer works"
    ],
    a: 0,
    e: "A known error is 'a problem that has been analysed but has not been resolved'. Known errors are managed in the error control phase of problem management."
  },
  {
    t: "practices",
    q: "What is a workaround?",
    o: [
      "A solution that reduces or eliminates the impact of an incident or problem for which a full resolution is not yet available",
      "A permanent fix for a problem",
      "An emergency change implemented without authorization",
      "A method for bypassing the change schedule"
    ],
    a: 0,
    e: "A workaround reduces or eliminates the impact of an incident or problem for which a full resolution is not yet available. Some workarounds reduce the likelihood of incidents. Workarounds are documented in problem records and should be re-evaluated regularly."
  },
  {
    t: "practices",
    q: "What is the purpose of the change enablement practice?",
    o: [
      "To maximize the number of successful service and product changes by ensuring risks are properly assessed, authorizing changes to proceed, and managing the change schedule",
      "To move new or changed components to live environments",
      "To make new and changed services available for use",
      "To minimize the negative impact of unplanned interruptions"
    ],
    a: 0,
    e: "Change enablement maximizes the number of successful service and product changes by ensuring that risks have been properly assessed, authorizing changes to proceed, and managing the change schedule. Deployment management (option 2) moves components to live environments; release management (option 3) makes services available for use."
  },
  {
    t: "practices",
    q: "What is the definition of a change?",
    o: [
      "The addition, modification, or removal of anything that could have a direct or indirect effect on services",
      "Any modification to the IT infrastructure",
      "A new version of a service released to users",
      "An update to the service catalogue"
    ],
    a: 0,
    e: "A change is 'the addition, modification, or removal of anything that could have a direct or indirect effect on services'. The scope typically includes IT infrastructure, applications, documentation, processes, and supplier relationships."
  },
  {
    t: "practices",
    q: "What are the three types of change described in the change enablement practice?",
    o: [
      "Standard, normal, and emergency changes",
      "Minor, major, and critical changes",
      "Planned, unplanned, and urgent changes",
      "Simple, complex, and automated changes"
    ],
    a: 0,
    e: "The three change types are: standard (low-risk, pre-authorized, well understood and fully documented), normal (need to be scheduled, assessed, and authorized following a process), and emergency (must be implemented as soon as possible, with expedited assessment and authorization)."
  },
  {
    t: "practices",
    q: "What is a standard change?",
    o: [
      "A low-risk, pre-authorized change that is well understood and fully documented, and can be implemented without additional authorization",
      "A change that must be assessed by the change authority every time",
      "A change implemented urgently to resolve an incident",
      "Any change requested through the service desk"
    ],
    a: 0,
    e: "Standard changes are low-risk, pre-authorized, well understood, and fully documented. They can be implemented without needing additional authorization — often initiated as service requests."
  },
  {
    t: "practices",
    q: "Which statement about emergency changes is CORRECT?",
    o: [
      "The assessment and authorization is expedited to ensure they can be implemented quickly",
      "They must always be authorized by the CAB",
      "They do not require any authorization",
      "They must always be tested fully before implementation"
    ],
    a: 0,
    e: "Emergency changes must be implemented as soon as possible, so assessment and authorization are expedited. Some documentation may be deferred until after implementation, and there may be a separate (often smaller, more senior) change authority for emergency changes."
  },
  {
    t: "practices",
    q: "Who decides whether a normal change should be authorized?",
    o: [
      "The change authority",
      "The service desk agent who logged it",
      "The user who requested it",
      "The supplier"
    ],
    a: 0,
    e: "It is essential that the correct change authority is assigned to each type of change. In high-velocity organizations, change authority may be decentralized — e.g., peer review — rather than a traditional CAB."
  },
  {
    t: "practices",
    q: "What does the change schedule help to do?",
    o: [
      "Help plan changes, assist in communication, avoid conflicts, and assign resources",
      "Record all incidents and their resolution times",
      "Track improvement ideas across the organization",
      "Document known errors and workarounds"
    ],
    a: 0,
    e: "The change schedule is used to help plan changes, assist in communication, avoid conflicts, and assign resources. It can also be used after changes are deployed, to provide information for incident management, problem management, and improvement planning."
  },
  {
    t: "practices",
    q: "What is the purpose of the service request management practice?",
    o: [
      "To support the agreed quality of a service by handling all pre-defined, user-initiated service requests in an effective and user-friendly manner",
      "To restore service after unplanned interruptions",
      "To capture demand for incidents and requests as the single point of contact",
      "To authorize changes to services"
    ],
    a: 0,
    e: "Service request management supports the agreed quality of a service by handling all pre-defined, user-initiated service requests effectively and in a user-friendly manner. Service requests are a normal part of service delivery — not a failure or degradation (which are incidents)."
  },
  {
    t: "practices",
    q: "Which of the following is an example of a service request?",
    o: [
      "A request for information about how to create a document",
      "The network is running slowly",
      "An application is not available",
      "A degradation in the quality of a service"
    ],
    a: 0,
    e: "Service requests include requests for service delivery actions, information, resource access, feedback, or compliments/complaints. Failures or degradations of service (options 2-4) are incidents."
  },
  {
    t: "practices",
    q: "Which statement about service requests is CORRECT?",
    o: [
      "Steps for fulfilling requests should be well-known and proven, and fulfilment can often be automated",
      "Service requests always require complex approvals by the CAB",
      "Service requests are handled the same way as major incidents",
      "New workflows should be created for every individual request"
    ],
    a: 0,
    e: "Service requests are pre-defined, so fulfilment steps should be well-known and proven, with clear expectations of fulfilment times. Standardization and automation improve efficiency. Some requests require simple approvals (e.g. financial), but not CAB-level authorization."
  },
  {
    t: "practices",
    q: "What is the purpose of the service desk practice?",
    o: [
      "To capture demand for incident resolution and service requests, acting as the entry point and single point of contact for the service provider with all of its users",
      "To resolve all technical problems within the organization",
      "To monitor technology components and detect events",
      "To negotiate service level agreements with customers"
    ],
    a: 0,
    e: "The service desk captures demand for incident resolution and service requests. It should be the entry point and single point of contact for the service provider with all of its users."
  },
  {
    t: "practices",
    q: "Which skills are MOST important for service desk staff?",
    o: [
      "Empathy, emotional intelligence, communication, and customer service skills",
      "Deep technical expertise in all supported systems",
      "Advanced programming abilities",
      "Contract negotiation skills"
    ],
    a: 0,
    e: "Service desks focus on people and business rather than just technical issues. Staff need empathy, emotional intelligence, effective communication, and incident analysis/prioritization skills — they demonstrate the human face of the organization."
  },
  {
    t: "practices",
    q: "Which statement about service desks is CORRECT?",
    o: [
      "Service desks may use a variety of channels for access, such as phone, portals, chat, email, and walk-in",
      "A service desk must always be a physical team in a single location",
      "Service desks should only accept requests by phone",
      "The service desk must resolve all issues without escalation"
    ],
    a: 0,
    e: "Service desks provide various channels for access: phone calls, service portals and mobile apps, chat (including chatbots), email, walk-in desks, text messages, and social media. They can be centralized or virtual, and they escalate issues to support teams when needed."
  },
  {
    t: "practices",
    q: "What is the purpose of the service level management practice?",
    o: [
      "To set clear business-based targets for service levels, and to ensure that delivery of services is properly assessed, monitored, and managed against these targets",
      "To handle all user-initiated service requests",
      "To ensure suppliers' performance is managed appropriately",
      "To maximize the number of successful changes"
    ],
    a: 0,
    e: "Service level management sets clear business-based targets for service levels and ensures that delivery of services is properly assessed, monitored, and managed against these targets. It provides end-to-end visibility of the organization's services."
  },
  {
    t: "practices",
    q: "What is a service level agreement (SLA)?",
    o: [
      "A documented agreement between a service provider and a customer that identifies both services required and the expected level of service",
      "A contract between the organization and its suppliers",
      "A report showing incident resolution statistics",
      "An internal target for the service desk team"
    ],
    a: 0,
    e: "An SLA is 'a documented agreement between a service provider and a customer that identifies both services required and the expected level of service'."
  },
  {
    t: "practices",
    q: "What does the 'watermelon SLA' effect describe?",
    o: [
      "SLAs that appear green (targets met) while the customer's real experience is poor (red inside)",
      "SLAs that cover too many services at once",
      "SLAs written in overly technical language",
      "SLAs negotiated only in the summer"
    ],
    a: 0,
    e: "The watermelon SLA effect occurs when SLA metrics show green (e.g., 99.9% uptime achieved) but do not reflect the customer's actual experience, which may be poor — green on the outside, red on the inside. SLAs should relate to defined outcomes, not just single operational metrics."
  },
  {
    t: "practices",
    q: "Which of the following are key requirements for successful SLAs?",
    o: [
      "They must relate to defined services, relate to defined outcomes, reflect an agreement between provider and customer, and be simply written and easy to understand",
      "They must include only system-based metrics such as server uptime",
      "They must be defined solely by the service provider",
      "They must be reviewed only when a major incident occurs"
    ],
    a: 0,
    e: "Successful SLAs relate to a defined service, relate to defined outcomes (not just operational metrics), reflect a genuine agreement/engagement between provider and customer, and are simply written and easy to understand for all parties."
  },
  {
    t: "practices",
    q: "Which practice involves customer engagement activities like listening, discovery, capturing information, and measurement?",
    o: ["Service level management", "Deployment management", "IT asset management", "Monitoring and event management"],
    a: 0,
    e: "Service level management requires focus and effort to engage with customers: initial listening, discovery and information capture, and ongoing measurement and process discussions to build and maintain the relationship."
  },
  {
    t: "practices",
    q: "What is the purpose of the information security management practice?",
    o: [
      "To protect the information needed by the organization to conduct its business",
      "To store all organizational data in a single repository",
      "To ensure accurate information about configuration items is available",
      "To observe services and record changes of state"
    ],
    a: 0,
    e: "Information security management protects the information needed by the organization to conduct its business — including understanding and managing risks to the confidentiality, integrity, and availability of information (as well as authentication and non-repudiation)."
  },
  {
    t: "practices",
    q: "Which aspects of information does information security management aim to protect?",
    o: [
      "Confidentiality, integrity, and availability",
      "Speed, accuracy, and volume",
      "Cost, quality, and time",
      "Utility, warranty, and value"
    ],
    a: 0,
    e: "Information security management manages risks to the confidentiality, integrity, and availability of information (the 'CIA triad'), and also covers authentication and non-repudiation."
  },
  {
    t: "practices",
    q: "What is the purpose of the relationship management practice?",
    o: [
      "To establish and nurture the links between the organization and its stakeholders at strategic and tactical levels",
      "To ensure suppliers and their performance are managed appropriately",
      "To handle service requests from users",
      "To maintain relationships between configuration items"
    ],
    a: 0,
    e: "Relationship management establishes and nurtures links between the organization and its stakeholders at strategic and tactical levels — including identification, analysis, monitoring, and continual improvement of relationships."
  },
  {
    t: "practices",
    q: "What is the purpose of the supplier management practice?",
    o: [
      "To ensure the organization's suppliers and their performances are managed appropriately to support the seamless provision of quality products and services",
      "To establish links with all stakeholders at strategic levels",
      "To purchase goods at the lowest possible cost",
      "To manage the organization's internal teams"
    ],
    a: 0,
    e: "Supplier management ensures the organization's suppliers and their performances are managed appropriately to support the seamless provision of quality products and services — including creating closer, more collaborative supplier relationships."
  },
  {
    t: "practices",
    q: "What is the purpose of the IT asset management practice?",
    o: [
      "To plan and manage the full lifecycle of all IT assets, to help the organization maximize value, control costs, manage risks, and meet regulatory and contractual requirements",
      "To ensure accurate configuration information is available when needed",
      "To move hardware and software to live environments",
      "To record and report selected changes of state"
    ],
    a: 0,
    e: "IT asset management plans and manages the full lifecycle of all IT assets to maximize value, control costs, manage risks, support decision-making about purchase/re-use/retirement, and meet regulatory and contractual requirements."
  },
  {
    t: "practices",
    q: "What is an IT asset?",
    o: [
      "Any financially valuable component that can contribute to the delivery of an IT product or service",
      "Any component that needs to be managed to deliver an IT service",
      "Only the hardware owned by the organization",
      "Any document stored by the IT department"
    ],
    a: 0,
    e: "An IT asset is 'any financially valuable component that can contribute to the delivery of an IT product or service'. Compare with a configuration item (CI): 'any component that needs to be managed in order to deliver an IT service' — the definitions differ in the financial focus."
  },
  {
    t: "practices",
    q: "What is the purpose of the monitoring and event management practice?",
    o: [
      "To systematically observe services and service components, and record and report selected changes of state identified as events",
      "To protect the organization's information",
      "To restore normal service as quickly as possible",
      "To authorize and schedule changes"
    ],
    a: 0,
    e: "Monitoring and event management systematically observes services and service components, and records and reports selected changes of state identified as events — identifying and prioritizing them and establishing appropriate responses."
  },
  {
    t: "practices",
    q: "What is an event?",
    o: [
      "Any change of state that has significance for the management of a service or other configuration item",
      "An unplanned interruption to a service",
      "A user request for information",
      "A meeting of the change authority"
    ],
    a: 0,
    e: "An event is 'any change of state that has significance for the management of a service or other configuration item (CI)'. Events are typically recognized through notifications created by an IT service, CI, or monitoring tool."
  },
  {
    t: "practices",
    q: "Which are the three types of events?",
    o: [
      "Informational, warning, and exception",
      "Minor, major, and critical",
      "Standard, normal, and emergency",
      "Green, amber, and red"
    ],
    a: 0,
    e: "Events are classified as informational (no action needed, e.g. successful login), warning (allows action before negative impact, e.g. disk nearing capacity), and exception (indicates a breach of norm — may indicate an incident, e.g. server down)."
  },
  {
    t: "practices",
    q: "What is the purpose of the release management practice?",
    o: [
      "To make new and changed services and features available for use",
      "To move components to live environments",
      "To maximize the number of successful changes",
      "To plan the lifecycle of IT assets"
    ],
    a: 0,
    e: "Release management makes new and changed services and features available for use. Note the distinction: deployment management MOVES components to live environments; release management makes them AVAILABLE for use."
  },
  {
    t: "practices",
    q: "In DevOps environments, release management is often closely integrated with which techniques?",
    o: [
      "Continuous integration and continuous delivery, often using blue/green releases or feature flags",
      "Annual release calendars only",
      "Manual approval boards for every release",
      "Physical media distribution"
    ],
    a: 0,
    e: "In high-velocity/DevOps environments, releases can be enabled through CI/CD pipelines, with techniques such as blue/green releases and feature flags allowing functionality to be deployed but released to users gradually or selectively."
  },
  {
    t: "practices",
    q: "What is the purpose of the service configuration management practice?",
    o: [
      "To ensure that accurate and reliable information about the configuration of services, and the CIs that support them, is available when and where it is needed",
      "To manage the financial value of IT assets",
      "To observe services and detect events",
      "To make new services available for use"
    ],
    a: 0,
    e: "Service configuration management ensures accurate and reliable information about the configuration of services — and the configuration items (CIs) that support them — is available when and where it is needed, including how CIs relate to one another."
  },
  {
    t: "practices",
    q: "What is a configuration item (CI)?",
    o: [
      "Any component that needs to be managed in order to deliver an IT service",
      "Any financially valuable component",
      "Only software applications",
      "A record of a change request"
    ],
    a: 0,
    e: "A CI is 'any component that needs to be managed in order to deliver an IT service'. CIs and their relationships are typically recorded in a configuration management system (CMS) or CMDB."
  },
  {
    t: "practices",
    q: "What is the purpose of the deployment management practice?",
    o: [
      "To move new or changed hardware, software, documentation, processes, or any other component to live environments",
      "To make new and changed services available for use",
      "To authorize changes to services",
      "To handle user-initiated service requests"
    ],
    a: 0,
    e: "Deployment management moves new or changed hardware, software, documentation, processes, or any other component to live environments (and may also deploy to test/staging environments). Release management makes them available for use."
  },
  {
    t: "practices",
    q: "Which are recognized approaches to deployment?",
    o: [
      "Phased deployment, continuous delivery, big bang deployment, and pull deployment",
      "Standard, normal, and emergency deployment",
      "Waterfall and spiral deployment only",
      "Informational, warning, and exception deployment"
    ],
    a: 0,
    e: "Deployment approaches include: phased deployment (parts of the network/environments at a time), continuous delivery (components deployed when needed), big bang (all targets at once), and pull deployment (users download when they choose)."
  },
  {
    t: "practices",
    q: "Which practice is the entry point and single point of contact for the service provider with all of its users?",
    o: ["Service desk", "Relationship management", "Service level management", "Incident management"],
    a: 0,
    e: "The service desk should be the entry point/single point of contact for the service provider with ALL of its users. This is a frequently tested exam point."
  },
  {
    t: "practices",
    q: "Which practice recommends using a 'balanced scorecard'-style bundle of metrics rather than a single system-based metric?",
    o: ["Service level management", "Deployment management", "Change enablement", "Monitoring and event management"],
    a: 0,
    e: "Service level management warns against single system-based metrics (which lead to watermelon SLAs). Service levels should use a balanced bundle of metrics including business metrics, operational metrics, and customer feedback."
  },
  {
    t: "practices",
    q: "Which two practices are MOST closely related to moving components into production and making features usable?",
    o: [
      "Deployment management and release management",
      "Incident management and problem management",
      "Change enablement and service desk",
      "IT asset management and configuration management"
    ],
    a: 0,
    e: "Deployment management moves components to live environments; release management then makes the new/changed services and features available for use. They work together (with change enablement providing authorization)."
  },
  {
    t: "practices",
    q: "A user calls the service desk because their laptop is running very slowly, affecting their work. How should this be classified?",
    o: ["An incident", "A service request", "A problem", "An event"],
    a: 0,
    e: "A reduction in the quality of a service (slow performance affecting work) is an incident: 'an unplanned interruption to a service or reduction in the quality of a service'."
  },
  {
    t: "practices",
    q: "A user asks for access to a shared network folder, which is a pre-approved standard offering. How should this be classified?",
    o: ["A service request", "An incident", "A problem", "An emergency change"],
    a: 0,
    e: "A pre-defined, user-initiated request for access to a resource is a service request — a normal part of service delivery, handled by service request management."
  },
  {
    t: "practices",
    q: "After several similar incidents, a technician investigates and identifies a faulty driver as the likely cause. What has been identified?",
    o: ["A problem", "A workaround", "A known error", "An event"],
    a: 0,
    e: "A cause (or potential cause) of one or more incidents is a problem. Once the problem is analysed but not yet resolved, it becomes a known error."
  },
  {
    t: "practices",
    q: "Which practices are typically involved in restoring normal service after a major incident, and preventing its recurrence?",
    o: [
      "Incident management (restore) and problem management (prevent recurrence)",
      "Release management and deployment management",
      "Supplier management and relationship management",
      "IT asset management and configuration management"
    ],
    a: 0,
    e: "Incident management focuses on rapid restoration of service; problem management then identifies the causes and manages workarounds/known errors to reduce likelihood and impact of future incidents. The two practices are closely related but have different goals."
  },
  {
    t: "practices",
    q: "How does the ITIL 4 model group its 34 practices?",
    o: [
      "General management practices, service management practices, and technical management practices",
      "Strategic, tactical, and operational practices",
      "Core, extended, and optional practices",
      "People, process, and technology practices"
    ],
    a: 0,
    e: "ITIL 4 includes 34 practices in three groups: 14 general management practices (e.g. continual improvement, supplier management), 17 service management practices (e.g. incident management, SLM), and 3 technical management practices (e.g. deployment management)."
  },
  {
    t: "practices",
    q: "Which practice would MOST likely maintain a 'change schedule'?",
    o: ["Change enablement", "Service desk", "Monitoring and event management", "Release management"],
    a: 0,
    e: "Change enablement manages the change schedule, which helps plan changes, assist communication, avoid conflicts, and assign resources."
  },
  {
    t: "practices",
    q: "An organization wants to reduce the risk of incidents caused by capacity shortage by acting on early notifications before users are impacted. Which event type enables this?",
    o: ["Warning events", "Informational events", "Exception events", "Standard events"],
    a: 0,
    e: "Warning events allow action to be taken BEFORE any negative impact is experienced (e.g. a disk approaching capacity). Exception events indicate a breach has already occurred; informational events require no action."
  }
];

// ===== FLASHCARDS =====
const FLASHCARDS = [
  { f: "Service", b: "A means of enabling value co-creation by facilitating outcomes that customers want to achieve, without the customer having to manage specific costs and risks." },
  { f: "Service management", b: "A set of specialized organizational capabilities for enabling value for customers in the form of services." },
  { f: "Value", b: "The perceived benefits, usefulness, and importance of something. Value is subjective and is co-created between provider and consumer." },
  { f: "Organization", b: "A person or a group of people that has its own functions with responsibilities, authorities, and relationships to achieve its objectives." },
  { f: "Customer", b: "The role that defines the requirements for a service and takes responsibility for the outcomes of service consumption." },
  { f: "User", b: "The role that uses services." },
  { f: "Sponsor", b: "The role that authorizes the budget for service consumption." },
  { f: "Product", b: "A configuration of an organization's resources designed to offer value for a consumer." },
  { f: "Service offering", b: "A formal description of one or more services, designed to address the needs of a target consumer group. May include goods, access to resources, and service actions." },
  { f: "Service relationship", b: "A cooperation between a service provider and service consumer. Includes service provision, service consumption, and service relationship management." },
  { f: "Output", b: "A tangible or intangible deliverable of an activity." },
  { f: "Outcome", b: "A result for a stakeholder enabled by one or more outputs." },
  { f: "Cost", b: "The amount of money spent on a specific activity or resource. Services remove some costs from consumers and impose others." },
  { f: "Risk", b: "A possible event that could cause harm or loss, or make it more difficult to achieve objectives. Can also be defined as uncertainty of outcome." },
  { f: "Utility", b: "The functionality offered by a product or service to meet a particular need. 'What the service does' — fit for purpose." },
  { f: "Warranty", b: "Assurance that a product or service will meet agreed requirements. 'How the service performs' — fit for use. Addresses availability, capacity, security, continuity." },
  { f: "The 7 Guiding Principles", b: "1. Focus on value · 2. Start where you are · 3. Progress iteratively with feedback · 4. Collaborate and promote visibility · 5. Think and work holistically · 6. Keep it simple and practical · 7. Optimize and automate." },
  { f: "The 4 Dimensions", b: "1. Organizations and people · 2. Information and technology · 3. Partners and suppliers · 4. Value streams and processes. (Influenced by external PESTLE factors.)" },
  { f: "PESTLE", b: "External factors influencing the four dimensions: Political, Economic, Social, Technological, Legal, Environmental." },
  { f: "Service value system (SVS)", b: "Describes how all components and activities of the organization work together as a system to enable value creation. Components: guiding principles, governance, service value chain, practices, continual improvement. Input: opportunity/demand. Outcome: value." },
  { f: "Governance", b: "The means by which an organization is directed and controlled. Activities: evaluate, direct, monitor." },
  { f: "Service value chain", b: "An operating model with 6 activities: Plan · Improve · Engage · Design and transition · Obtain/build · Deliver and support." },
  { f: "Value stream", b: "A series of steps an organization undertakes to create and deliver products and services to consumers — a combination of value chain activities and practices for a specific scenario." },
  { f: "Process", b: "A set of interrelated or interacting activities that transform inputs into outputs." },
  { f: "Practice", b: "A set of organizational resources designed for performing work or accomplishing an objective. ITIL 4 has 34 practices in 3 groups (general, service, technical management)." },
  { f: "Continual improvement model (7 steps)", b: "What is the vision? → Where are we now? → Where do we want to be? → How do we get there? → Take action → Did we get there? → How do we keep the momentum going?" },
  { f: "Continual improvement register (CIR)", b: "A database or structured document to track and manage improvement ideas from identification through to final action." },
  { f: "Incident", b: "An unplanned interruption to a service or reduction in the quality of a service." },
  { f: "Incident management (purpose)", b: "To minimize the negative impact of incidents by restoring normal service operation as quickly as possible." },
  { f: "Problem", b: "A cause, or potential cause, of one or more incidents." },
  { f: "Known error", b: "A problem that has been analysed but has not been resolved." },
  { f: "Workaround", b: "A solution that reduces or eliminates the impact of an incident or problem for which a full resolution is not yet available." },
  { f: "Problem management (purpose + phases)", b: "To reduce the likelihood and impact of incidents by identifying actual and potential causes of incidents, and managing workarounds and known errors. Phases: problem identification → problem control → error control." },
  { f: "Change", b: "The addition, modification, or removal of anything that could have a direct or indirect effect on services." },
  { f: "Change enablement (purpose)", b: "To maximize the number of successful service and product changes by ensuring risks are properly assessed, authorizing changes to proceed, and managing the change schedule." },
  { f: "Change types", b: "Standard (low-risk, pre-authorized) · Normal (scheduled, assessed, authorized per process) · Emergency (expedited assessment and authorization)." },
  { f: "Service request", b: "A request from a user (or their authorized representative) that initiates a service action which has been agreed as a normal part of service delivery." },
  { f: "Service request management (purpose)", b: "To support the agreed quality of a service by handling all pre-defined, user-initiated service requests in an effective and user-friendly manner." },
  { f: "Service desk (purpose)", b: "To capture demand for incident resolution and service requests. It should be the entry point and single point of contact for the service provider with all of its users." },
  { f: "Service level management (purpose)", b: "To set clear business-based targets for service levels, and ensure that delivery of services is properly assessed, monitored, and managed against these targets." },
  { f: "Service level agreement (SLA)", b: "A documented agreement between a service provider and a customer that identifies both services required and the expected level of service." },
  { f: "Information security management (purpose)", b: "To protect the information needed by the organization to conduct its business. Manages risks to confidentiality, integrity, availability (+ authentication and non-repudiation)." },
  { f: "Relationship management (purpose)", b: "To establish and nurture the links between the organization and its stakeholders at strategic and tactical levels." },
  { f: "Supplier management (purpose)", b: "To ensure the organization's suppliers and their performances are managed appropriately to support the seamless provision of quality products and services." },
  { f: "IT asset", b: "Any financially valuable component that can contribute to the delivery of an IT product or service." },
  { f: "IT asset management (purpose)", b: "To plan and manage the full lifecycle of all IT assets: maximize value, control costs, manage risks, support decisions, meet regulatory/contractual requirements." },
  { f: "Event", b: "Any change of state that has significance for the management of a service or other configuration item. Types: informational, warning, exception." },
  { f: "Monitoring and event management (purpose)", b: "To systematically observe services and service components, and record and report selected changes of state identified as events." },
  { f: "Release management (purpose)", b: "To make new and changed services and features AVAILABLE FOR USE." },
  { f: "Deployment management (purpose)", b: "To MOVE new or changed hardware, software, documentation, processes, or any other component TO LIVE environments." },
  { f: "Configuration item (CI)", b: "Any component that needs to be managed in order to deliver an IT service." },
  { f: "Service configuration management (purpose)", b: "To ensure that accurate and reliable information about the configuration of services, and the CIs that support them, is available when and where it is needed." },
  { f: "Deployment approaches", b: "Phased deployment · Continuous delivery · Big bang deployment · Pull deployment." },
  { f: "Value chain: Plan", b: "Ensures a shared understanding of the vision, current status, and improvement direction for all four dimensions and all products and services." },
  { f: "Value chain: Improve", b: "Ensures continual improvement of products, services, and practices across all value chain activities and the four dimensions." },
  { f: "Value chain: Engage", b: "Provides understanding of stakeholder needs, transparency, continual engagement, and good relationships with all stakeholders." },
  { f: "Value chain: Design and transition", b: "Ensures products and services continually meet stakeholder expectations for quality, costs, and time-to-market." },
  { f: "Value chain: Obtain/build", b: "Ensures service components are available when and where needed, and meet agreed specifications." },
  { f: "Value chain: Deliver and support", b: "Ensures services are delivered and supported according to agreed specifications and stakeholders' expectations." }
];

// ===== STUDY NOTES =====
const NOTES = [
  {
    title: "1 · Key Concepts of Service Management",
    body: `
<h4>Core definitions</h4>
<ul>
<li><b>Service:</b> a means of enabling value co-creation by facilitating outcomes that customers want to achieve, without the customer having to manage specific costs and risks.</li>
<li><b>Service management:</b> a set of specialized organizational capabilities for enabling value for customers in the form of services.</li>
<li><b>Value:</b> the perceived benefits, usefulness, and importance of something. Value is <b>subjective</b> and is <b>co-created</b> between provider and consumer.</li>
<li><b>Organization:</b> a person or group of people with its own functions, responsibilities, authorities, and relationships to achieve its objectives.</li>
</ul>
<h4>Consumer roles — memorize these!</h4>
<ul>
<li><b>Customer</b> — defines requirements and takes responsibility for outcomes.</li>
<li><b>User</b> — uses the service.</li>
<li><b>Sponsor</b> — authorizes the budget.</li>
</ul>
<h4>Products, offerings and relationships</h4>
<ul>
<li><b>Product:</b> a configuration of an organization's resources designed to offer value for a consumer.</li>
<li><b>Service offering:</b> a formal description of one or more services for a target consumer group. May include <b>goods</b> (ownership transferred), <b>access to resources</b>, and <b>service actions</b>.</li>
<li><b>Service relationship:</b> service provision + service consumption + service relationship management.</li>
</ul>
<h4>Value: outcomes, costs, risks</h4>
<ul>
<li><b>Output:</b> a tangible or intangible <i>deliverable</i> of an activity.</li>
<li><b>Outcome:</b> a <i>result</i> for a stakeholder enabled by one or more outputs. <i>(Photographer: album = output; preserved memories = outcome.)</i></li>
<li><b>Costs and risks:</b> a service <b>removes</b> some costs/risks from the consumer and <b>imposes</b> others. Value = benefits of outcomes minus costs and risks.</li>
</ul>
<h4>Utility vs Warranty</h4>
<ul>
<li><b>Utility</b> = what the service <b>does</b> — functionality — <b>fit for purpose</b>.</li>
<li><b>Warranty</b> = how the service <b>performs</b> — <b>fit for use</b> — availability, capacity, security, continuity.</li>
<li>A service needs <b>both</b> utility and warranty to create value.</li>
</ul>`
  },
  {
    title: "2 · The 7 Guiding Principles",
    body: `
<p>A <b>guiding principle</b> is a recommendation that guides an organization in all circumstances. Consider ALL of them in every situation (not all will be equally relevant).</p>
<ol>
<li><b>Focus on value</b> — everything maps to value for stakeholders. Know your consumer; mind CX/UX; focus on value during operations, not just projects.</li>
<li><b>Start where you are</b> — don't start from scratch; assess and <b>measure</b> the current state directly; reuse what works.</li>
<li><b>Progress iteratively with feedback</b> — small manageable iterations; feedback loops; MVPs; fail fast, learn fast.</li>
<li><b>Collaborate and promote visibility</b> — work across silos; involve the right people; make work and progress visible; avoid hidden work.</li>
<li><b>Think and work holistically</b> — no service/practice/department stands alone; end-to-end view across all four dimensions.</li>
<li><b>Keep it simple and practical</b> — minimum number of steps; outcome-based thinking; if it produces no value, eliminate it.</li>
<li><b>Optimize and automate</b> — <b>optimize FIRST, then automate</b>; use technology for frequent/repetitive tasks; save human effort for where it adds real value.</li>
</ol>
<p><b>Exam tip:</b> scenario questions usually contain a keyword — "reuse existing" → start where you are · "silos/transparency" → collaborate and promote visibility · "end-to-end" → think and work holistically · "MVP/feedback" → progress iteratively · "eliminate wasteful steps" → keep it simple.</p>`
  },
  {
    title: "3 · The 4 Dimensions of Service Management",
    body: `
<p>All four dimensions must be considered for every service; neglecting one leads to poor quality or inefficiency.</p>
<ol>
<li><b>Organizations and people</b> — structure, roles & responsibilities, culture, leadership, staffing, skills and competencies.</li>
<li><b>Information and technology</b> — information & knowledge needed to manage services; technologies (workflow, AI, cloud, knowledge bases); security & compliance of information.</li>
<li><b>Partners and suppliers</b> — relationships with other organizations involved in design, development, deployment, delivery and support; contracts; service integration strategy.</li>
<li><b>Value streams and processes</b> — how the parts work in an integrated, coordinated way; activities, workflows, controls, procedures.
  <ul><li><b>Value stream:</b> a series of steps to create and deliver products/services to consumers.</li>
  <li><b>Process:</b> a set of interrelated activities that transform inputs into outputs.</li></ul></li>
</ol>
<p>External <b>PESTLE</b> factors (Political, Economic, Social, Technological, Legal, Environmental) influence all four dimensions.</p>`
  },
  {
    title: "4 · The Service Value System (SVS)",
    body: `
<p>The <b>SVS</b> describes how all components and activities of the organization work together as a system to enable value creation. It helps overcome <b>organizational silos</b>.</p>
<p><b>Inputs:</b> opportunity & demand → <b>Outcome:</b> value.</p>
<h4>The 5 components of the SVS</h4>
<ol>
<li><b>Guiding principles</b> — recommendations for all circumstances.</li>
<li><b>Governance</b> — how the organization is directed and controlled: <b>evaluate, direct, monitor</b>.</li>
<li><b>Service value chain</b> — the operating model (6 activities, below).</li>
<li><b>Practices</b> — 34 sets of organizational resources for performing work.</li>
<li><b>Continual improvement</b> — recurring activity at all levels.</li>
</ol>
<h4>The 6 value chain activities</h4>
<ul>
<li><b>Plan</b> — shared understanding of vision, current status, improvement direction.</li>
<li><b>Improve</b> — continual improvement of products, services, practices.</li>
<li><b>Engage</b> — stakeholder needs, transparency, relationships.</li>
<li><b>Design & transition</b> — quality, costs, time-to-market.</li>
<li><b>Obtain/build</b> — components available when/where needed, to agreed specs.</li>
<li><b>Deliver & support</b> — services delivered/supported per agreed specs and expectations.</li>
</ul>
<p>Value chain activities + practices combine into <b>value streams</b> for specific scenarios.</p>`
  },
  {
    title: "5 · Continual Improvement",
    body: `
<h4>The continual improvement model — 7 steps (in order!)</h4>
<ol>
<li><b>What is the vision?</b> — business vision, mission, goals.</li>
<li><b>Where are we now?</b> — baseline assessment of current state.</li>
<li><b>Where do we want to be?</b> — measurable targets, gap analysis (KPIs/CSFs).</li>
<li><b>How do we get there?</b> — define the improvement plan.</li>
<li><b>Take action</b> — execute (agile or waterfall).</li>
<li><b>Did we get there?</b> — check against baseline and targets.</li>
<li><b>How do we keep the momentum going?</b> — reinforce, embed, communicate success.</li>
</ol>
<h4>Continual improvement practice</h4>
<ul>
<li><b>Purpose:</b> align practices and services with changing business needs through ongoing improvement.</li>
<li><b>CIR (continual improvement register):</b> tracks improvement ideas from identification to action. Organizations may hold several CIRs.</li>
<li>Improvement is <b>everyone's</b> responsibility; leadership must embed it in the culture. It appears in the SVS as a component, in the value chain as the 'improve' activity, AND as a practice.</li>
</ul>`
  },
  {
    title: "6 · The 7 'Detail' Practices (know these deeply)",
    body: `
<h4>Continual improvement</h4><p>Align practices/services with changing business needs. Tool: CIR.</p>
<h4>Change enablement</h4>
<p><b>Purpose:</b> maximize successful changes via risk assessment, authorization, and the change schedule.</p>
<ul>
<li><b>Change:</b> addition, modification, or removal of anything that could affect services.</li>
<li><b>Standard</b> change: low-risk, <b>pre-authorized</b>, fully documented.</li>
<li><b>Normal</b> change: scheduled, assessed, authorized per process by a <b>change authority</b>.</li>
<li><b>Emergency</b> change: implemented ASAP; <b>expedited</b> assessment/authorization; documentation may be deferred; may use a separate senior change authority.</li>
</ul>
<h4>Incident management</h4>
<p><b>Purpose:</b> minimize negative impact of incidents by <b>restoring normal service operation as quickly as possible</b>. Incident = unplanned interruption or quality reduction. Prioritize by business impact; use swarming for complex incidents.</p>
<h4>Problem management</h4>
<p><b>Purpose:</b> reduce likelihood/impact of incidents by identifying causes and managing workarounds and known errors.</p>
<ul><li>Phases: <b>problem identification → problem control → error control</b>.</li>
<li>Problem = cause of incidents · Known error = analysed but unresolved problem · Workaround = reduces impact when full resolution isn't available.</li></ul>
<h4>Service request management</h4>
<p><b>Purpose:</b> handle all <b>pre-defined, user-initiated</b> requests effectively and user-friendly. Requests are a normal part of delivery (info, access, feedback) — NOT failures. Standardize & automate where possible.</p>
<h4>Service desk</h4>
<p><b>Purpose:</b> capture demand for incident resolution and service requests; the <b>entry point / single point of contact</b> for the provider with all users. Skills: empathy, communication, emotional intelligence. Many channels: phone, portal, chat, email, walk-in.</p>
<h4>Service level management</h4>
<p><b>Purpose:</b> set clear business-based targets for service levels; assess, monitor, manage delivery against them.</p>
<ul><li><b>SLA:</b> documented agreement identifying services required and expected level.</li>
<li>Good SLAs: relate to a defined service and outcomes; genuine agreement; simply written. Avoid the <b>watermelon SLA</b> (green metrics, unhappy customer).</li></ul>`
  },
  {
    title: "7 · The 8 'Purpose-only' Practices (recall the purpose)",
    body: `
<ul>
<li><b>Information security management</b> — protect the organization's information: <b>confidentiality, integrity, availability</b> (+ authentication, non-repudiation).</li>
<li><b>Relationship management</b> — establish and nurture links between the organization and its <b>stakeholders</b> at strategic and tactical levels.</li>
<li><b>Supplier management</b> — ensure <b>suppliers</b> and their performance are managed appropriately for seamless quality provision.</li>
<li><b>IT asset management</b> — plan and manage the full <b>lifecycle</b> of all IT assets (maximize value, control costs, manage risk, meet regulatory requirements). IT asset = any <b>financially valuable</b> component.</li>
<li><b>Monitoring and event management</b> — systematically <b>observe</b> services/components; record & report <b>events</b> (changes of state). Event types: informational · warning · exception.</li>
<li><b>Release management</b> — make new/changed services and features <b>available for use</b>.</li>
<li><b>Service configuration management</b> — ensure accurate, reliable info about <b>configuration items (CIs)</b> and their relationships is available when needed. CI = any component that needs to be managed to deliver an IT service.</li>
<li><b>Deployment management</b> — <b>move</b> components <b>to live environments</b>. Approaches: phased · continuous delivery · big bang · pull.</li>
</ul>
<p><b>Classic exam trap:</b> release vs deployment — <i>deployment moves, release makes available</i>. And IT asset (financial value) vs CI (needs to be managed).</p>`
  },
  {
    title: "8 · Exam Format & Tips",
    body: `
<ul>
<li><b>40</b> multiple-choice questions · <b>60 minutes</b> (75 if not in your native language) · closed book.</li>
<li>Pass mark: <b>26/40 (65%)</b>.</li>
<li>Every question has exactly one correct answer out of four options.</li>
</ul>
<h4>Strategy</h4>
<ul>
<li>Watch for qualifiers: <b>BEST, MOST, PRIMARY, FIRST</b> — several answers may be partially right; pick the best one.</li>
<li>Learn the <b>exact wording</b> of practice purposes and definitions — many questions are near-verbatim.</li>
<li>Eliminate obviously wrong options first; you can usually get to a 50/50.</li>
<li>Answer every question — there is no negative marking.</li>
<li>Aim for consistent <b>80%+</b> on the simulator here before booking the exam.</li>
</ul>`
  }
];
