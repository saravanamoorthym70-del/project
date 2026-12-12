/* Seeds demo data. Safe to re-run: existing records are kept. Usage: npm run seed */
const config = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const Student = require('../models/Student');
const Department = require('../models/Department');
const AcademicYear = require('../models/AcademicYear');
const Project = require('../models/Project');
const { ROLES: R, S } = require('./constants');

(async () => {
  config.assertEnv();
  await connectDB(config.mongoUri);
  const pw = process.env.SEED_PASSWORD || 'Password@123';
  const hash = await User.hashPassword(pw);

  const depts = {};
  for (const [code, name] of [['CSE', 'Computer Science and Engineering'], ['IT', 'Information Technology'], ['ECE', 'Electronics and Communication Engineering'], ['MECH', 'Mechanical Engineering']]) {
    depts[code] = (await Department.findOne({ code })) || (await Department.create({ code, name }));
  }
  const year = (await AcademicYear.findOne({ label: '2026-27' })) ||
    (await AcademicYear.create({ label: '2026-27', startDate: new Date('2026-06-01'), endDate: new Date('2027-05-31'), isActive: true, submissionDeadline: new Date('2027-03-31') }));

  const upsertUser = async (name, email, role, department) =>
    (await User.findOne({ email })) || (await User.create({ name, email, role, department, passwordHash: hash }));

  const admin = await upsertUser('System Admin', 'admin@college.edu', R.ADMIN);
  const hod = await upsertUser('Dr. Meena Krishnan', 'hod.cse@college.edu', R.HOD, depts.CSE._id);
  await Department.updateOne({ _id: depts.CSE._id }, { hod: hod._id });
  const g1 = await upsertUser('Prof. Arun Kumar', 'guide1@college.edu', R.GUIDE, depts.CSE._id);
  await upsertUser('Prof. Lakshmi Devi', 'guide2@college.edu', R.GUIDE, depts.CSE._id);

  const students = [];
  for (const [i, [name, email, roll]] of [['Priya Sharma', 'student1@college.edu', '25CS101'], ['Rahul Verma', 'student2@college.edu', '25CS102']].entries()) {
    const u = await upsertUser(name, email, R.STUDENT, depts.CSE._id);
    if (!(await Student.exists({ user: u._id }))) await Student.create({ user: u._id, rollNumber: roll, department: depts.CSE._id, academicYear: year._id, semester: 6 + i });
    students.push(u);
  }

  const s1 = await Student.findOne({ user: students[0]._id });
  if (!(await Project.exists({ studentUser: students[0]._id }))) {
    await Project.create({
      title: 'AI-Based Plagiarism Detection for Engineering Reports', domain: 'Machine Learning', type: 'THESIS',
      abstract: 'A system that compares student reports against a corpus using embeddings and highlights suspicious overlaps for faculty review.',
      student: s1._id, studentUser: students[0]._id, department: depts.CSE._id, academicYear: year._id, deadline: year.submissionDeadline,
      status: S.DRAFT, progressPercent: 5, statusHistory: [{ to: S.DRAFT, action: 'CREATE', by: students[0]._id, byRole: R.STUDENT }],
    });
  }
  await require('mongoose').syncIndexes();
  console.log('\nSeed complete. All demo accounts use password:', pw);
  console.table([admin, hod, g1, ...students].map((u) => ({ role: u.role, email: u.email })));
  console.log('Also created: guide2@college.edu (GUIDE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
