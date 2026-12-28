try {
    require('c:\\Users\\hp\\Desktop\\Projects\\legal pro\\ethiopian-legal-ai-system\\app.js');
    console.log('✓ SYNTAX VALID');
} catch (e) {
    console.log('✗ SYNTAX ERROR:');
    console.log(e.message);
    console.log('Line:', e.stack.split('\n')[0]);
}
