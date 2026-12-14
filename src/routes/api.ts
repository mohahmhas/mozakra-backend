import { Router } from 'express';
import { authRouter ,sessionRouter,emailVerificationRouter} from '../modules/auth/index.js';
import { userRouter } from '../modules/users/index.js';
import { courseRouter } from '../modules/courses/index.js';
import { lessonRouter } from '../modules/lessons/index.js';
import { enrollmentRouter } from '../modules/enrollments/index.js';

import { progressRouter } from '../modules/progress/index.js';
import { quizRouter } from "../modules/quizzes/index.js";


const apiRouter = Router();

apiRouter.use('/auth', authRouter);

apiRouter.use('/auth', emailVerificationRouter);

apiRouter.use('/sessions', sessionRouter);

apiRouter.use('/users', userRouter);

apiRouter.use('/courses', courseRouter);

apiRouter.use('/', lessonRouter);

apiRouter.use('/enrollments',enrollmentRouter);

apiRouter.use('/',progressRouter);

apiRouter.use('/', quizRouter);


export default apiRouter;