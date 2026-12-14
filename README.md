# GitHub-OpenSource

<div align="center">

**An open-source GitHub-style platform for hosting, reviewing, and collaborating on software projects.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22+-339933.svg)](https://nodejs.org/)
[![Tests](https://img.shields.io/badge/tests-passing-brightgreen.svg)](test/server.test.js)

</div>

---

## About

GitHub-OpenSource is a lightweight, self-hostable collaboration platform inspired by GitHub. It provides repository management, issues, pull requests, and a clean browser interface backed by SQLite.

## Features

- Create and browse repositories
- Public and private repository visibility
- Track issues with titles and descriptions
- Create pull requests with source and target branches
- Responsive dark-mode interface
- SQLite persistence with no external database required
- Docker support

## Getting Started

### Prerequisites

- [Node.js 22 or newer](https://nodejs.org/)
- [Docker](https://www.docker.com/) (optional)

### Installation

Clone the repository:

```bash
git clone https://github.com/chambtai-sys/GitHub-OpenSource.git
cd GitHub-OpenSource
```

### Run Locally

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The application stores its SQLite database in `data/app.sqlite`.

### Run with Docker

```bash
docker build -t github-opensource .
docker run --rm -p 3000:3000 github-opensource
```

## Usage

1. Select **New repository** to create a repository.
2. Open a repository from the sidebar.
3. Create issues in the **Issues** tab.
4. Create pull requests in the **Pull requests** tab.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/repositories` | List repositories |
| `POST` | `/api/repositories` | Create a repository |
| `GET` | `/api/repositories/:name/issues` | List repository issues |
| `POST` | `/api/repositories/:name/issues` | Create an issue |
| `GET` | `/api/repositories/:name/pulls` | List pull requests |
| `POST` | `/api/repositories/:name/pulls` | Create a pull request |

## Testing

```bash
npm test
```

The test suite covers repository creation and validation, duplicate repository handling, issues, and pull requests.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes and add tests.
4. Open a pull request.

## License

This project is licensed under the [MIT License](LICENSE).

## Security

Do not include secrets, credentials, or private data in issues, pull requests, or repository descriptions.
