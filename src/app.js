const sejourRouter = require('./routes/sejour');
const eventRouter = require('./routes/event');
const activiteRouter = require('./routes/activite');

// Définir les routes
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/sejours', sejourRouter);
app.use('/api/events', eventRouter);
app.use('/api/activites', activiteRouter); 