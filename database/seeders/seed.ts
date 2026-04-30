import dotenv from 'dotenv';
dotenv.config({ path: '../apps/api/.env' });

import sequelize from '../apps/api/src/config/database';
import { User, Document, Clause, ChatMessage } from '../apps/api/src/models';
import bcrypt from 'bcryptjs';

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('Connected to MySQL');
    await sequelize.sync({ force: true });
    console.log('Tables recreated');

    // Create demo user
    const passwordHash = await bcrypt.hash('demo123', 10);
    const user = await User.create({
      name: 'Demo User',
      email: 'demo@lexsimplify.com',
      password_hash: passwordHash,
    });

    // --- Document 1: Rental Agreement ---
    const doc1 = await Document.create({
      user_id: user.id,
      original_filename: 'Rental_Agreement_Mumbai.pdf',
      file_type: 'pdf',
      file_path: './uploads/sample_rental.pdf',
      status: 'done',
      raw_text: 'Sample rental agreement text...',
      summary: 'By signing this, you are agreeing to rent a 2BHK flat in Mumbai for 11 months at ₹25,000/month. You must pay a security deposit of ₹1,00,000 (4 months rent). You cannot sublet the property. The landlord can increase rent by 10% annually. You must give 2 months notice before leaving. The landlord can enter the property with 24 hours notice. Maintenance charges of ₹3,000/month are separate. You are responsible for all interior repairs.',
      missing_clauses: JSON.stringify([
        'Dispute resolution mechanism (arbitration clause)',
        'Force majeure / Act of God clause',
        'Inventory list of existing fixtures',
        'Penalty clause for late rent payment',
        'Clause for return of security deposit timeline',
      ]),
      red_flag_count: 3,
    });

    const rentalClauses = [
      { index: 1, title: 'Term of Lease', original: 'The lease shall be for a period of 11 months commencing from the date of execution of this agreement.', simplified: 'You are renting this place for 11 months starting from the day you sign this agreement.', risk: 'safe' as const, explanation: '' },
      { index: 2, title: 'Monthly Rent', original: 'The Lessee shall pay a monthly rent of Rs. 25,000/- to the Lessor on or before the 5th of each calendar month.', simplified: 'You must pay ₹25,000 every month before the 5th. Late payments could cause problems.', risk: 'safe' as const, explanation: '' },
      { index: 3, title: 'Security Deposit', original: 'The Lessee shall deposit a sum of Rs. 1,00,000/- as security deposit which shall be refunded at the time of vacating subject to deductions.', simplified: 'You pay ₹1,00,000 upfront as security. The landlord can deduct from this for damages when you leave, but the agreement does not specify a timeline for returning it.', risk: 'caution' as const, explanation: 'No specific timeline for refund of security deposit is mentioned. Under Indian tenancy law, landlords should return deposits within 1-2 months of vacating.' },
      { index: 4, title: 'Rent Escalation', original: 'The rent shall be subject to an annual increase of 10% upon renewal of this agreement.', simplified: 'The rent goes up by 10% each year if you renew. This is on the higher side.', risk: 'danger' as const, explanation: '10% annual rent escalation is above the typical 5-7% range in Indian rental markets. This could significantly increase costs over time.' },
      { index: 5, title: 'Subletting Restriction', original: 'The Lessee shall not sublet, assign or transfer the property or any part thereof to any third party without prior written consent.', simplified: 'You cannot let anyone else live here or share the space without written permission from the landlord.', risk: 'safe' as const, explanation: '' },
      { index: 6, title: 'Landlord Entry Rights', original: 'The Lessor shall have the right to enter and inspect the premises at any time with 24 hours notice to the Lessee.', simplified: 'The landlord can come and inspect the property anytime, as long as they tell you 24 hours before.', risk: 'caution' as const, explanation: 'While 24 hours notice is standard, the clause allows entry at "any time" which could be disruptive. Consider negotiating for reasonable hours.' },
      { index: 7, title: 'Maintenance & Repairs', original: 'All interior repairs and maintenance shall be borne by the Lessee. Structural repairs shall be the responsibility of the Lessor.', simplified: 'You pay for all repairs inside the flat (plumbing, electrical, etc). The landlord only fixes structural issues like walls and foundation.', risk: 'danger' as const, explanation: 'This places a broad burden on the tenant. Under standard practice, pre-existing issues should be the landlord\'s responsibility.' },
      { index: 8, title: 'Termination Clause', original: 'Either party may terminate this agreement by providing 2 months written notice. Early termination by Lessee shall result in forfeiture of security deposit.', simplified: 'You need to give 2 months notice to leave. If you leave early, you lose your entire ₹1,00,000 security deposit.', risk: 'danger' as const, explanation: 'Complete forfeiture of security deposit upon early termination is harsh. Indian courts have ruled that forfeiture should be proportional and not punitive.' },
    ];

    for (const c of rentalClauses) {
      await Clause.create({
        document_id: doc1.id,
        clause_index: c.index,
        title: c.title,
        original_text: c.original,
        simplified_text: c.simplified,
        risk_level: c.risk,
        explanation: c.explanation,
      });
    }

    // --- Document 2: Employment Contract ---
    const doc2 = await Document.create({
      user_id: user.id,
      original_filename: 'Employment_Contract_TechCorp.pdf',
      file_type: 'pdf',
      file_path: './uploads/sample_employment.pdf',
      status: 'done',
      raw_text: 'Sample employment contract...',
      summary: 'By signing this, you are agreeing to work as a Software Engineer at TechCorp India Pvt. Ltd. for an annual CTC of ₹12,00,000. You have a 3-month notice period. The company owns all intellectual property you create. There is a 1-year non-compete clause covering all of India. You get 18 days of paid leave per year. The company can transfer you to any office location in India.',
      missing_clauses: JSON.stringify([
        'Gratuity payment terms (mandatory under Payment of Gratuity Act)',
        'Provident Fund contribution details',
        'Sexual harassment prevention policy reference (POSH Act)',
        'Data protection and privacy clause',
      ]),
      red_flag_count: 2,
    });

    const employmentClauses = [
      { index: 1, title: 'Position & Compensation', original: 'The Employee is appointed as Software Engineer with an annual CTC of Rs. 12,00,000.', simplified: 'You will work as a Software Engineer and earn ₹12 lakh per year (total cost to company).', risk: 'safe' as const, explanation: '' },
      { index: 2, title: 'Notice Period', original: 'Either party may terminate employment by providing 90 days written notice or salary in lieu thereof.', simplified: 'You or the company must give 3 months notice before ending your job. You can pay 3 months salary instead of working the notice period.', risk: 'caution' as const, explanation: '90-day notice period is standard for senior roles but lengthy. Ensure the buy-out option is feasible for you financially.' },
      { index: 3, title: 'Intellectual Property', original: 'All inventions, designs, and works created during employment shall be the exclusive property of the Company.', simplified: 'Everything you create while working here belongs to the company — including side projects done on company time or equipment.', risk: 'caution' as const, explanation: 'Broad IP assignment. Consider negotiating clarity on personal projects done outside work hours with personal equipment.' },
      { index: 4, title: 'Non-Compete Clause', original: 'For a period of 12 months post-termination, Employee shall not engage in competing business anywhere in India.', simplified: 'After you leave, you cannot work for any competitor anywhere in India for 1 full year.', risk: 'danger' as const, explanation: 'Non-compete clauses are generally unenforceable in India under Section 27 of the Indian Contract Act. However, they can still cause legal harassment.' },
      { index: 5, title: 'Transfer Clause', original: 'The Company reserves the right to transfer the Employee to any of its offices or subsidiaries across India.', simplified: 'The company can move you to any of their offices in India without your consent.', risk: 'danger' as const, explanation: 'Unrestricted transfer clause with no mention of relocation support, notice period, or right to refuse. This could significantly disrupt your life.' },
      { index: 6, title: 'Leave Policy', original: 'Employee shall be entitled to 18 days of paid leave per calendar year.', simplified: 'You get 18 days of paid vacation per year.', risk: 'safe' as const, explanation: '' },
    ];

    for (const c of employmentClauses) {
      await Clause.create({
        document_id: doc2.id,
        clause_index: c.index,
        title: c.title,
        original_text: c.original,
        simplified_text: c.simplified,
        risk_level: c.risk,
        explanation: c.explanation,
      });
    }

    console.log('✅ Seed data created successfully!');
    console.log('   Demo login: demo@lexsimplify.com / demo123');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
