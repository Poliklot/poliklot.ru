import type {copy} from './site';

type Domain = typeof copy.ru.stackDomains[number];
export type Tool = Domain['tools'][number];

// Tools used together, including the handoffs between disciplines.
const kits: Tool[][] = [
	['React', 'TypeScript', 'Next.js', 'Storybook', 'Playwright'],
	['Vue', 'JavaScript', 'CSS', 'Vitest', 'TypeScript'],
	['Astro', 'HTML', 'CSS', 'Web performance', 'Lighthouse'],
	['Design systems', 'Figma', 'Storybook', 'Accessibility', 'React'],
	['Node.js', 'NestJS', 'REST', 'OpenAPI', 'TypeScript'],
	['PostgreSQL', 'SQL', 'Prisma', 'GraphQL', 'NestJS'],
	['Redis', 'Kafka', 'WebSockets', 'Node.js', 'Docker'],
	['Docker', 'Kubernetes', 'Nginx', 'Linux', 'Trivy'],
	['Terraform', 'Ansible', 'Vault', 'Kubernetes', 'Linux'],
	['GitHub Actions', 'Dependabot', 'CI checks', 'Code review', 'Docker'],
	['GitLab CI', 'Trivy', 'CI checks', 'Docker', 'Vault'],
	['Prometheus', 'Grafana', 'Sentry', 'Kubernetes', 'Nginx'],
	['Codex', 'MCP', 'Agent workflows', 'Automation', 'Code review'],
	['OpenAI API', 'Prompt engineering', 'LLM evals', 'RAG', 'MCP'],
	['RAG', 'Embeddings', 'pgvector', 'PostgreSQL', 'OpenAI API'],
	['Flutter', 'Dart', 'Firebase', 'iOS', 'Android'],
	['App Store', 'Google Play', 'Flutter', 'CI checks', 'GitHub Actions'],
	['Push notifications', 'Deep links', 'Firebase', 'iOS', 'Android'],
	['Playwright', 'E2E', 'Accessibility', 'CI checks', 'TypeScript'],
	['Vitest', 'Jest', 'ESLint', 'Prettier', 'TypeScript'],
];

export function partners(tool: Tool) {
	const kit = kits.find(items => items[0] === tool) ?? kits.find(items => items.includes(tool))!;
	return kit.filter(item => item !== tool);
}

export const directions: Record<Domain['key'], string> = {
	frontend: 'Frontend', backend: 'Backend', devsecops: 'DevSecOps',
	ai: 'AI', mobile: 'Mobile', quality: 'Design & QA',
};
