import child from "node:child_process"

type ExecOpts = {
	cwd?: string
	stdio?: "overlapped" | "pipe" | "ignore" | "inherit"
}

export async function exec(cmd: string, opts: ExecOpts = {}) {
	const { cwd, stdio = "inherit" } = opts
	return new Promise((resolve, reject) => {
		try {
			const res = child.execSync(cmd, {
				cwd,
				stdio
			})
			resolve(res)
		} catch (error) {
			reject(error)
		}
	})
}
