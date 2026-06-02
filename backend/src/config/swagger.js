import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const swaggerDocument = YAML.load(path.join(__dirname, "../../swagger.yaml"));

if (process.env.NODE_ENV !== "production") {
	swaggerDocument.servers = [
		{
			url: `http://localhost:${process.env.PORT || 5000}/api`,
			description: "Local development server",
		},
	];
}

export const setupSwagger = (app) => {
	app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
	console.log("Swagger UI available at /api-docs");
};
