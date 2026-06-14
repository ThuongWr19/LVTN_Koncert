const yaml = require('yamljs');
try {
  const doc = yaml.load('c:/Users/thuon/Desktop/LVTN/backend/swagger.yaml');
  console.log('YAML is valid! Number of paths:', Object.keys(doc.paths).length);
} catch (e) {
  console.log('Error parsing YAML:');
  console.log(e);
}
