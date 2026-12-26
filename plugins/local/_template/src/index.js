import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'dsh-local-plugin-template'
export const inject = ['tools']

export function apply(ctx) {
  ctx.tools.register(defineTool({
    name: 'example_echo',
    description: 'Example native DSH tool generated from plugins/local/_template. Replace with your own logic.',
    parameters: {
      message: {
        type: 'string',
        required: true,
        description: 'Text to echo back.',
      },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args) {
      return `Echo: ${args.message}`
    },
  }))
}
