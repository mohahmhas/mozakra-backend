
import { emailService } from '../infrastructure/email.service.js';

async function testEmail() {
  try {
    await emailService.verifyConnection();

    console.log('Email server connection successful! **__^^');
  } catch (error) {
    console.error('Email connection failed:', error);
    process.exitCode = 1;
  }
}

await testEmail();

//i want export this function to be used in app.ts file and call it there
export { testEmail };
