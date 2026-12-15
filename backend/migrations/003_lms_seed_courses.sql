-- ============================================================================
-- EduMind AI+ — Real Initial LMS Catalog Seed (10 Categories, 6 Complete Courses)
-- Migration: 003_lms_seed_courses.sql (Idempotent: safe to re-run)
-- ============================================================================

-- 1. Seed all 10 Course Categories
INSERT INTO public.course_categories (id, slug, name, description, icon, display_order) VALUES
  ('10000000-0000-0000-0000-000000000001', 'programming-cs', 'Programming and Computer Science', 'Core programming languages, algorithms, data structures, and software design.', '</>', 1),
  ('10000000-0000-0000-0000-000000000002', 'web-development', 'Web Development', 'Modern frontend, backend, APIs, databases, and cloud deployment.', '◈', 2),
  ('10000000-0000-0000-0000-000000000003', 'ai-ml', 'Artificial Intelligence and Machine Learning', 'Machine learning, neural networks, NLP, and generative AI systems.', '✦', 3),
  ('10000000-0000-0000-0000-000000000004', 'data-science', 'Data Science', 'Python analytics, NumPy, Pandas, statistics, and exploratory data analysis.', '◫', 4),
  ('10000000-0000-0000-0000-000000000005', 'mathematics', 'Mathematics', 'Algebra, calculus, linear algebra, probability, and discrete mathematics.', '∫', 5),
  ('10000000-0000-0000-0000-000000000006', 'science-engineering', 'Science and Engineering', 'Physics, electronics, systems engineering, and computational modeling.', '⚙', 6),
  ('10000000-0000-0000-0000-000000000007', 'cybersecurity', 'Cybersecurity', 'Network defense, cryptography, authentication, and secure coding.', '🛡', 7),
  ('10000000-0000-0000-0000-000000000008', 'cloud-computing', 'Cloud Computing', 'Distributed architecture, serverless Workers, containers, and DevOps.', '☁', 8),
  ('10000000-0000-0000-0000-000000000009', 'communication-skills', 'Communication Skills', 'Technical writing, presentations, interviewing, and collaboration.', '◎', 9),
  ('10000000-0000-0000-0000-000000000010', 'business-management', 'Business and Management', 'Product strategy, agile delivery, finance basics, and leadership.', '▤', 10)
ON CONFLICT (slug) DO NOTHING;

-- 2. Seed 6 Initial Complete Courses
INSERT INTO public.courses (
  id, slug, category_id, title, description, academic_level, difficulty, instructor_name,
  duration_hours, total_lessons, learning_objectives, prerequisites, skills_gained,
  is_published, is_featured, approval_status
) VALUES
  (
    '20000000-0000-0000-0000-000000000001',
    'python-programming-for-beginners',
    '10000000-0000-0000-0000-000000000001',
    'Python Programming for Beginners',
    'Master Python from first principles: variables, operators, control flow, functions, collections, file handling, object-oriented programming, and hands-on mini projects.',
    'Beginner / Secondary+',
    'Beginner',
    'Maya Patel',
    14.0,
    5,
    '["Write clean, readable Python scripts using variables, operators, and control flow","Design reusable functions and work fluently with lists, tuples, and dictionaries","Read and write files safely and structure programs with classes and objects","Build and test practical CLI mini projects"]'::jsonb,
    '["Basic computer literacy","No prior coding experience required"]'::jsonb,
    '["Python 3","Control Flow","Functions","Data Structures","File I/O","Object-Oriented Programming"]'::jsonb,
    TRUE, TRUE, 'approved'
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'full-stack-web-development',
    '10000000-0000-0000-0000-000000000002',
    'Full-Stack Web Development',
    'Build production web applications end to end with semantic HTML, modern CSS, JavaScript, React, Next.js concepts, Node.js, Express APIs, relational databases, authentication, and deployment.',
    'Intermediate / Undergraduate',
    'Intermediate',
    'Dr. Liam Chen',
    24.0,
    5,
    '["Build accessible, responsive interfaces with HTML, CSS, JavaScript, and React","Design RESTful APIs with Node.js and Express connected to a relational database","Implement secure JWT/session authentication and protected routes","Deploy full-stack applications with environment secrets and HTTPS"]'::jsonb,
    '["Basic programming concepts","Familiarity with using a code editor and browser DevTools"]'::jsonb,
    '["HTML5 & CSS3","JavaScript ES6+","React & Next.js","Node.js & Express","Auth & Deployment"]'::jsonb,
    TRUE, TRUE, 'approved'
  ),
  (
    '20000000-0000-0000-0000-000000000003',
    'artificial-intelligence-fundamentals',
    '10000000-0000-0000-0000-000000000003',
    'Artificial Intelligence Fundamentals',
    'Understand how modern AI works — from search and supervised machine learning to neural networks, deep learning, natural language processing, generative AI, and practical applied projects.',
    'Intermediate',
    'Intermediate',
    'Dr. Ananya Rao',
    18.0,
    4,
    '["Distinguish rule-based AI, classical machine learning, deep learning, and generative AI","Explain how neural networks learn via forward passes, loss functions, and backpropagation","Design effective NLP and LLM prompts with evaluation guardrails","Build an applied AI project with clear evaluation metrics"]'::jsonb,
    '["Basic Python programming","High-school algebra and probability"]'::jsonb,
    '["Machine Learning","Neural Networks","Deep Learning","NLP","Generative AI","Model Evaluation"]'::jsonb,
    TRUE, TRUE, 'approved'
  ),
  (
    '20000000-0000-0000-0000-000000000004',
    'data-science-with-python',
    '10000000-0000-0000-0000-000000000004',
    'Data Science with Python',
    'Turn raw datasets into actionable insights using Python, NumPy arrays, Pandas DataFrames, data cleaning workflows, exploratory data analysis, visualization, and applied statistics.',
    'Intermediate',
    'Intermediate',
    'Prof. Elena Gomez',
    16.0,
    4,
    '["Perform vectorized numerical computing with NumPy","Clean, merge, group, and transform tabular data with Pandas","Conduct exploratory data analysis (EDA) and build clear visualizations","Apply descriptive and inferential statistics to real datasets"]'::jsonb,
    '["Python Programming for Beginners or equivalent"]'::jsonb,
    '["NumPy","Pandas","Data Cleaning","Data Visualization","EDA","Applied Statistics"]'::jsonb,
    TRUE, FALSE, 'approved'
  ),
  (
    '20000000-0000-0000-0000-000000000005',
    'database-management-systems',
    '10000000-0000-0000-0000-000000000001',
    'Database Management Systems',
    'Master relational database theory and hands-on PostgreSQL engineering: SQL queries, joins, normalization (1NF–3NF), B-tree indexing, transactions, and real schema design projects.',
    'Intermediate',
    'Intermediate',
    'Marcus Holloway',
    15.0,
    4,
    '["Write accurate SQL queries using filtering, aggregation, CTEs, and multi-table JOINs","Normalize schemas through 1NF, 2NF, and 3NF to eliminate update anomalies","Diagnose slow queries using EXPLAIN plans and B-tree indexes in PostgreSQL","Design and build a production relational database schema"]'::jsonb,
    '["Basic familiarity with tables or spreadsheets"]'::jsonb,
    '["SQL","Relational Modeling","Normalization","JOINs","Indexing","PostgreSQL"]'::jsonb,
    TRUE, FALSE, 'approved'
  ),
  (
    '20000000-0000-0000-0000-000000000006',
    'cybersecurity-fundamentals',
    '10000000-0000-0000-0000-000000000007',
    'Cybersecurity Fundamentals',
    'Build practical security instincts: CIA triad, networking fundamentals, common web and social threats (OWASP Top 10), authentication, modern encryption, secure coding, and defense best practices.',
    'Beginner / Intermediate',
    'Beginner',
    'Nadia Al-Mansoor',
    12.0,
    4,
    '["Apply the CIA triad and threat modeling to real software systems","Explain TCP/IP, DNS, TLS/HTTPS, and how common attacks exploit them","Implement safe authentication, password hashing, and encryption fundamentals","Prevent injection, XSS, and broken access control with secure coding"]'::jsonb,
    '["Basic understanding of the web and operating systems"]'::jsonb,
    '["Security Fundamentals","Networking Basics","Threat Analysis","Authentication","Cryptography","Secure Coding"]'::jsonb,
    TRUE, TRUE, 'approved'
  )
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed Modules & Lessons (Course 1 example in SQL; full 6-course curriculum also mirrored in lms_seed_data.py)
INSERT INTO public.course_modules (id, course_id, title, description, sort_order) VALUES
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Module 1: Python Fundamentals, Variables & Operators', 'Core syntax, data types, and expressions.', 1),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Module 2: Control Flow, Functions & Data Structures', 'Conditionals, loops, reusable functions, lists, tuples, and dictionaries.', 2),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'Module 3: File Handling, OOP & Mini Project', 'Persistent files, classes/objects, and a complete Student Gradebook project.', 3)
ON CONFLICT (course_id, sort_order) DO NOTHING;

INSERT INTO public.course_lessons (
  id, course_id, module_id, title, lesson_type, content_markdown, code_example, exercise_prompt, duration_minutes, sort_order, is_preview
) VALUES
  (
    '40000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    'Variables, Data Types & Operators',
    'text',
    'Python uses dynamic typing: variables bind names to values such as integers (`int`), floating-point numbers (`float`), strings (`str`), and booleans (`bool`). Arithmetic (`+`, `-`, `*`, `/`, `//`, `%`, `**`), comparison (`==`, `!=`, `<`, `>`), and logical (`and`, `or`, `not`) operators let you express calculations cleanly.',
    E'student_name = "Alex"\nscores = [88, 92, 79]\naverage = sum(scores) / len(scores)\npassed = average >= 70\nprint(f"{student_name}: {average:.1f}% (Passed: {passed})")',
    'Create variables for 3 exam scores, compute their integer floor average using //, and print whether the student earned honors (>= 85).',
    20, 1, TRUE
  ),
  (
    '40000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000002',
    'Conditionals, Loops & Functions',
    'text',
    'Use `if / elif / else` to branch on boolean conditions, `for` loops to iterate over sequences, `while` loops for condition-controlled repetition, and `def` to package reusable logic with parameters and return values.',
    E'def grade_letter(score: float) -> str:\n    if score >= 90:\n        return "A"\n    elif score >= 80:\n        return "B"\n    elif score >= 70:\n        return "C"\n    return "Needs Review"\n\nfor s in [95, 84, 62]:\n    print(s, "->", grade_letter(s))',
    'Write a function `count_passing(scores, threshold=70)` that loops over a list and returns how many scores meet or exceed the threshold.',
    25, 2, FALSE
  ),
  (
    '40000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000002',
    'Lists, Tuples & Dictionaries',
    'text',
    'Lists (`[]`) are ordered and mutable; tuples (`()`) are ordered and immutable; dictionaries (`{key: value}`) provide O(1) average-case lookups by key. Choosing the right collection makes code clearer and faster.',
    E'course_credits = {"Python": 3, "Algorithms": 4, "Databases": 3}\ntopics = ["variables", "loops", "functions"]\ncoordinates = (10, 20)\nfor name, cred in course_credits.items():\n    print(f"{name}: {cred} credits")',
    'Build a dictionary mapping 3 student names to lists of scores, then print each student''s highest score.',
    25, 3, FALSE
  ),
  (
    '40000000-0000-0000-0000-000000000004',
    '20000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000003',
    'File Handling & Object-Oriented Programming',
    'text',
    'Always open files with `with open(...)` context managers so file handles close automatically even when errors occur. Group state and behavior into classes with `__init__` and methods to model domain entities cleanly.',
    E'class Student:\n    def __init__(self, name: str, scores: list[float]):\n        self.name = name\n        self.scores = scores\n\n    def average(self) -> float:\n        return sum(self.scores) / len(self.scores) if self.scores else 0.0\n\nalex = Student("Alex", [85, 91, 88])\nprint(f"{alex.name} avg: {alex.average():.2f}")',
    'Add a `save_summary(path)` method to `Student` that writes the student''s name and average score to a text file using `with open(path, "w")`.',
    30, 4, FALSE
  ),
  (
    '40000000-0000-0000-0000-000000000005',
    '20000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000003',
    'Mini Project: CLI Study Tracker',
    'interactive',
    'Combine functions, dictionaries, file I/O, and classes to build a command-line Study Tracker that records completed lessons, calculates progress percentages, and exports a JSON report.',
    E'import json\n\ntracker = {"Python": 5, "SQL": 3}\nwith open("progress.json", "w", encoding="utf-8") as f:\n    json.dump(tracker, f, indent=2)',
    'Extend the Study Tracker to load existing JSON on startup (handling FileNotFoundError) and add a function to log a new study session.',
    35, 5, FALSE
  )
ON CONFLICT (id) DO NOTHING;

-- Openly licensed external resources
INSERT INTO public.course_resources (id, course_id, title, resource_type, url, license_note) VALUES
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Official Python 3 Tutorial', 'link', 'https://docs.python.org/3/tutorial/', 'PSF License (Free & Open)'),
  ('50000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'MDN Web Docs — Learn Web Development', 'link', 'https://developer.mozilla.org/en-US/docs/Learn', 'CC-BY-SA 2.5 (Free & Open)'),
  ('50000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', 'Google Machine Learning Crash Course', 'link', 'https://developers.google.com/machine-learning/crash-course', 'CC-BY 4.0 (Free & Open)'),
  ('50000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', 'Pandas Official User Guide', 'link', 'https://pandas.pydata.org/docs/user_guide/index.html', 'BSD-3-Clause (Free & Open)'),
  ('50000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000005', 'PostgreSQL Official Documentation', 'link', 'https://www.postgresql.org/docs/current/tutorial.html', 'PostgreSQL License (Free & Open)'),
  ('50000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000006', 'OWASP Top 10 Web Application Security Risks', 'link', 'https://owasp.org/www-project-top-ten/', 'CC-BY-SA 4.0 (Free & Open)')
ON CONFLICT (id) DO NOTHING;
