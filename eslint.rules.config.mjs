// Valida la sintaxis (gramática oficial ANTLR de Firebase) y patrones inseguros de firestore.rules.  Uso: npm run lint:rules
import firebaseRules from '@firebase/eslint-plugin-security-rules';

export default [firebaseRules.configs['flat/recommended']];
