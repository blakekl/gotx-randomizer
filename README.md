# 🎮 GotX Randomizer

> **A comprehensive web application for exploring and randomizing games from the Retro Handhelds Discord community's "Game of the X" programs.**

[![Live Application](https://img.shields.io/badge/🌐_Live_App-gotx.retrohandhelds.gg-blue?style=for-the-badge)](https://gotx.retrohandhelds.gg)
[![Tests](https://img.shields.io/badge/Tests-Vitest-blue?style=for-the-badge)](#testing)
[![TypeScript](https://img.shields.io/badge/TypeScript-100%25-blue?style=for-the-badge&logo=typescript)](#tech-stack)

---

## 🌟 **What is GotX Randomizer?**

The **GotX Randomizer** is your gateway to discovering games from the Retro Handhelds community's gaming programs. Whether you're looking for a random game to play or want to explore the rich history of community nominations and winners, this application has you covered.

### **🎯 Core Features**

Engineering: [asynchronous GraphQL data foundation](docs/asynchronous-api.md)
documents endpoint configuration, lazy feature loading and recovery-only snapshot preservation.

- **🎲 Game Randomizer** - Get random games from various GotX programs with customizable filters
- **🏆 Theme Browser** - Explore the complete history of GotX themes across all programs
- **📊 Statistics Dashboard** - Detailed analytics on nominations, completions, and trends
- **🔍 Game Database** - Search and browse the entire collection of featured games
- **👥 User Profiles** - Track individual user nominations, wins, and completions

---

## 🏆 **Supported GotX Programs**

### **Game of the Month (GotM)**

Monthly themed competitions with year-based categories (Pre-96, 96-99, 2000+)

- **Multiple winners per theme** based on release year categories
- **Rich nomination history** with detailed breakdowns

### **Retrobit**

Curated selection of standout retro games

- **Single winner per theme** showcasing exceptional retro titles
- **Focused curation** highlighting gaming gems

### **RPG Program**

Dedicated role-playing game themes and competitions

- **RPG-specific categories** with specialized filtering
- **Enhanced completion tracking** with RetroAchievements integration

### **Game of the Year (GotY)**

Annual awards celebrating the best games across multiple categories

- **Multiple award categories** (Best Platformer, Best RPG, etc.)
- **Year-based organization** with comprehensive winner showcases

### **Game of the Week of the Year (GotWotY)**

Special annual recognition for weekly standouts

- **Annual compilation** of weekly highlights
- **Community celebration** of consistent excellence

---

## 🚀 **Key Features & Capabilities**

### **🎲 Smart Randomization**

- **Multi-program filtering** - Include/exclude specific GotX programs
- **Time-to-beat filtering** - Find games that fit your schedule
- **Hidden game management** - Customize your randomization pool
- **Instant results** with detailed game information

### **🏆 Comprehensive Theme Browser**

- **Complete theme history** across all GotX programs
- **Interactive game details** - Click any game for full information
- **Responsive design** - Perfect on desktop and mobile

### **📊 Rich Analytics**

- **Nomination trends** over time
- **User success rates** and participation metrics
- **Game popularity** and completion statistics
- **Interactive charts** with detailed breakdowns

### **🔍 Advanced Search & Discovery**

- **Full-text game search** across all titles and metadata
- **User profile exploration** with detailed statistics
- **Game detail modals** with comprehensive information
- **Cross-referenced data** linking games, users, and themes

---

## 🛠️ **Tech Stack**

### **Frontend**

- **⚛️ React 18** with TypeScript for type-safe development
- **🎨 Bulma CSS** for responsive, modern UI components
- **📱 Mobile-first design** with responsive breakpoints
- **🔄 MobX** for reactive state management

### **Data & Performance**

- **Public GraphQL API** for all game, nomination, theme, user and statistics data
- **Native fetch** with loading, error, Retry and cancellation states; no SQLite fallback
- **🚀 Vite** for lightning-fast development and builds
- **📦 Asset optimization** with content hashing

### **Quality & Testing**

- **🧪 Vitest** testing framework with synthetic unit/integration fixtures
- **🎯 100% TypeScript** coverage for type safety
- **🔍 ESLint + Prettier** for code quality and consistency
- **🪝 Husky** for pre-commit hooks and quality gates

### **Deployment & CI/CD**

Publication and production operations are separately human-gated. Frontend builds
do not download backups, generate snapshots or synchronize a database.

---

## 🏗️ **Project Architecture**

### **📁 Directory Structure**

```
src/
├── components/          # Reusable UI components
├── api/                # Public GraphQL operations and asynchronous features
├── models/             # TypeScript interfaces and DTOs
├── pages/              # Route-based page components
│   ├── Randomizer/     # Game randomization features
│   ├── Themes/         # Theme browser and details
│   ├── Statistics/     # Analytics and charts
│   ├── Games/          # Game search and details
│   └── Users/          # User profiles and stats
├── stores/             # MobX state management
└── __tests__/          # Comprehensive test suite
```

### **🔄 Data Flow**

1. **Public GraphQL API** → Validated, paginated native fetch operations
2. **MobX Stores** → Reactive state management
3. **React Components** → Type-safe UI rendering
4. **Responsive Design** → Cross-device compatibility

---

## 🚀 **Getting Started**

### **Prerequisites**

- **Node.js 18+** (see `.nvmrc` for exact version)
- **npm** or **yarn** package manager

### **Installation**

```bash
# Clone the repository
git clone https://github.com/your-username/gotx-randomizer.git
cd gotx-randomizer

# Install dependencies
npm ci --ignore-scripts

# Set public VITE_GRAPHQL_ENDPOINT; see docs/asynchronous-api.md

# Start development server
npm run dev
```

### **Available Scripts**

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run test         # Run current test suite
npm run test:watch   # Run tests in watch mode
npm run lint         # Run ESLint
npm run prettier     # Format code with Prettier
```

---

## 🧪 **Testing**

Additional native gates: `node --test scripts/check-distribution-assets.mjs`,
`node scripts/check-source-cleanup.mjs`, `node scripts/check-test-discovery.mjs`,
and `node scripts/check-distribution.mjs .local/packaging-correction/implementation-dist`.
The last command performs an isolated ordinary TypeScript/Vite build and scans
every emitted file for SQLite/WASM assets, bytes and loader references.

`src/gotx-randomizer.sqlite` is retained unchanged for recovery only, never a
build/test input or output asset. The frontend SQL loader/store, dump parser and
`updb` command are removed. Human-owned recovery tooling/inputs remain preserved;
do not run recovery or publication commands for frontend setup/testing. No backup
download or production access is needed. Browser QA remains a separate gate.

The synthetic frontend suite covers supported API and UI contracts across:

- **✅ Unit Tests** - Individual component and function testing
- **✅ Integration Tests** - Page-level workflow testing
- **✅ API Tests** - Payload validation, pagination, failure, Retry and cancellation
- **✅ UI Tests** - User interaction and accessibility testing

```bash
# Run all tests
npm test

# Run tests with coverage report
npm run test:coverage

# Run tests in watch mode during development
npm run test:watch
```

---

## 📚 **Documentation**

Comprehensive documentation is available in the [`docs/`](./docs/) directory:

- **📖 [Project Context](./docs/project-context.md)** - Overview, architecture, and GotX programs
- **🎯 [Theme Browser](./docs/theme-browser-progress.md)** - Complete feature documentation
- **🗄️ [Database Schema](./docs/database-schema.md)** - Data structure and relationships
- **🔧 [Codebase Patterns](./docs/codebase-patterns.md)** - Development guidelines and best practices

---

## 🤝 **Contributing**

We welcome contributions to improve the GotX Randomizer! Here's how to get started:

### **Development Workflow**

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Follow** the existing code patterns and TypeScript conventions
4. **Add tests** for new functionality (maintain 100% coverage)
5. **Run** the full test suite (`npm test`)
6. **Commit** your changes (`git commit -m 'Add amazing feature'`)
7. **Push** to your branch (`git push origin feature/amazing-feature`)
8. **Open** a Pull Request

### **Code Quality Standards**

- **TypeScript** - All code must be properly typed
- **Testing** - New features require corresponding tests
- **Linting** - Code must pass ESLint and Prettier checks
- **Documentation** - Update relevant docs for significant changes

### **Areas for Contribution**

- **🎨 UI/UX improvements** - Enhanced user experience
- **📊 New analytics** - Additional statistics and insights
- **🔍 Search enhancements** - Improved discovery features
- **📱 Mobile optimization** - Better mobile experience
- **♿ Accessibility** - Improved accessibility features

---

## 📈 **Performance**

- **⚡ Fast initial load** - Optimized asset delivery
- **🗄️ Bounded data loading** - Paginated API operations
- **📱 Responsive design** - Smooth experience across devices
- **🔄 Smart caching** - Optimized for repeat visits

---

## 🎯 **Roadmap**

### **Upcoming Features**

- **🔄 Progressive loading** - Improved initial page performance
- **📱 PWA support** - Offline functionality and app-like experience
- **🔍 Enhanced search** - More powerful filtering and discovery
- **📊 Advanced analytics** - Deeper insights and trends

### **Future Enhancements**

- **🌐 API integration** - Source is API-backed; production cutover is separately gated
- **👥 User authentication** - Personalized experiences
- **🏆 Achievement system** - Gamification features
- **📱 Mobile app** - Native mobile applications

---

## 📄 **License**

This project is open source and available under the [MIT License](LICENSE).

---

## 🙏 **Acknowledgments**

- **🎮 Retro Handhelds Discord Community** - For the amazing GotX programs
- **⚛️ React Team** - For the excellent framework
- **🎨 Bulma** - For the beautiful CSS framework
- **🧪 Vitest Team** - For the fantastic testing experience

---

## 📞 **Support & Contact**

- **🌐 Live Application:** [gotx.retrohandhelds.gg](https://gotx.retrohandhelds.gg)
- **📚 Documentation:** [docs/](./docs/)
- **🐛 Issues:** [GitHub Issues](https://github.com/your-username/gotx-randomizer/issues)
- **💬 Community:** [Retro Handhelds Discord](https://discord.gg/retrohandhelds)

---

<div align="center">

**Made with ❤️ for the Retro Handhelds community**

[![Retro Handhelds](https://img.shields.io/badge/Retro_Handhelds-Community_Project-orange?style=for-the-badge)](https://retrohandhelds.gg)

</div>
