# GitHub-OpenSource

An open-source GitHub-style platform for hosting, reviewing, and collaborating on software projects.

## Project goals

- Host Git repositories and provide public or private project pages
- Support issues, pull requests, discussions, and code review
- Provide collaboration tools for teams and open-source communities
- Keep the platform extensible and easy to self-host

## Status

This project includes a working MVP with repository, issue, and pull-request pages backed by SQLite.
The repository is public and licensed under the MIT License.

## Run locally

Requires Node.js 22 or newer.

```bash
npm start
```

Open `http://localhost:3000`.

## Run with Docker

```bash
docker build -t github-opensource .
docker run --rm -p 3000:3000 github-opensource
```

## Test

```bash
npm test
```

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

This project is licensed under the [MIT License](LICENSE).
