/**
 * Suggested questions for each document title. Used only on the server: the
 * page sends a user the questions for documents their role can read, because
 * the questions themselves say what is in a document.
 */
export const QUESTIONS: Record<string, string[]> = {
  "Class Timetable": ["What are the class timings?", "Which classes are on Monday?", "Who teaches Machine Learning?", "Is there class on Saturday?"],
  "Clubs and Events": ["When does the Coding Club meet?", "When is the technical fest?", "When is sports day?"],
  "Exam Rules": ["When do the final exams start?", "What is the pass mark?", "How much attendance do I need for the exams?", "How do I apply for revaluation?"],
  "Fee Structure": ["How much is the tuition fee?", "Can I pay the tuition fee in instalments?", "What is the late payment charge?", "How much is the exam fee?"],
  "Hostel Guide": ["How much is the hostel fee?", "When does the hostel gate close?", "Can visitors come to the hostel?", "How do I get permission to stay out overnight?"],
  "Library Guide": ["What are the library timings?", "How many books can I borrow?", "What is the late fine for a library book?"],
  "Placement Guide": ["What CGPA do I need for placements?", "What are the placement rounds?", "When is placement training held?", "When does placement registration close?"],
  "Scholarship Guide": ["Who can get the merit scholarship?", "How much is the need-based scholarship?", "How do I apply for a scholarship?"],
  "Student Leave Policy": ["What do I need for medical leave?", "Can I get attendance credit for college events?"],
  "Department Budget": ["What is the department budget for 2027?", "How much of the budget is for lab equipment?", "Which programme does the department plan to close?"],
  "Disciplinary Records": ["Which disciplinary cases are open?", "Why was Rohan Kulkarni fined?", "When is the hearing for Joel Mathias?"],
  "Faculty Reviews": ["Which professor got the best feedback?", "Who is recommended for promotion?", "What feedback score did Prof. Vikram Shetty get?"],
  "Internal Marks Register": ["Who scored highest in Database Systems?", "What are the Operating Systems marks?", "What did Joel Mathias score in Database Systems?"],
  "Placement Offers Register": ["Which company hired Ananya Bhat?", "Who got the highest offer in 2026?", "What did Bluepeak Systems say about our students?"],
  "Staff Salaries": ["What are the salaries?", "Who earns the most?", "When is the next salary review?"],
};
