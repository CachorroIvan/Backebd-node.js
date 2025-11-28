const jwt = require('jsonwebtoken');

const API_BASE_PATH = process.env.API_URL || '/api/v1';

const secret = process.env.secret || 'my-dog-is-nice'; 

function authMiddleware() {
    return (req, res, next) => {
        const path = req.path;
        const method = req.method;
        

        if (path === `${API_BASE_PATH}/users/login` || path === `${API_BASE_PATH}/users/register`) {
            return next();
        }
        if (path.startsWith('/public/uploads/') && (method === 'GET' || method === 'OPTIONS')) {
            return next();
        }
        
        // Rutas GET/OPTIONS públicas (Productos, Categorías)
        const isPublicGet = (
            path.startsWith(`${API_BASE_PATH}/products`) || 
            path.startsWith(`${API_BASE_PATH}/categories`)) && 
            (method === 'GET' || method === 'OPTIONS');
        
        if (isPublicGet) {
            return next();
        }

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'The user is not authorized' });
        }

        const token = authHeader.split(' ')[1];

        try {
            const payload = jwt.verify(token, secret);
            
            if (!payload.isAdmin) {
                return res.status(401).json({ message: 'The user is not authorized' });
            }
            
            req.user = payload; 
            
            next();

        } catch (err) {
            return res.status(401).json({ message: 'The user is not authorized' });
        }
    }
}

module.exports = authMiddleware;