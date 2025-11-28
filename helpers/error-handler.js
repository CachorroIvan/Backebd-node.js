function errorHandler(err, req, res, next) {
    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({ message: 'The user is not authorized' });
    }
    // Handle body-parser JSON parse errors
    if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
        return res.status(400).json({ message: 'Invalid JSON payload', error: err.message });
    }

    if (err.name === 'ValidationError') {
        const details = Object.keys(err.errors || {}).map(key => ({ field: key, message: err.errors[key].message }));
        return res.status(400).json({ message: 'Validation failed', errors: details });
    }

    // Handle Mongoose CastError (invalid ObjectId)
    if (err.name === 'CastError') {
        return res.status(400).json({ message: 'Invalid identifier', error: err.message });
    }

    return res.status(500).json({ message: 'Server error', error: err && err.message ? err.message : err });
}

module.exports = errorHandler;