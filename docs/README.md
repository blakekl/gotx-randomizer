# 📚 **GotX Randomizer Documentation**

This directory contains comprehensive documentation for the GotX Randomizer project.

Start with [asynchronous-api.md](./asynchronous-api.md) for current API-backed
setup, data ownership and test/distribution gates. SQLite schema and older
feature receipts below are historical references, not current runtime setup or
fresh production/QA evidence. Recovery and publication are human-gated.

## 📋 **Documentation Files**

### **📖 [project-context.md](./project-context.md)**

**Main project overview and current status**

- Project overview and architecture
- GotX programs explanation (GotM, Retrobits, RPG, GotY, GotWotY)
- Privacy requirements and security considerations
- Technical stack and patterns
- Current feature status

### **🎯 [theme-browser-progress.md](./theme-browser-progress.md)**

**Complete theme browser feature documentation**

- Feature implementation details
- All 5 theme types with layouts
- Technical achievements and statistics
- Production deployment information
- **Status:** ✅ FEATURE COMPLETE

### **🗄️ [database-schema.md](./database-schema.md)**

**Comprehensive database documentation**

- Complete table schemas
- Relationship diagrams
- Query patterns and examples
- Data integrity rules
- Privacy filtering implementation

### **🔧 [codebase-patterns.md](./codebase-patterns.md)**

**Development patterns and best practices**

- Component architecture guidelines
- State management patterns
- Testing strategies
- Code organization principles
- TypeScript usage patterns

---

## 🎯 **Quick Reference**

### **For New Developers:**

1. Start with `project-context.md` for project overview
2. Review `codebase-patterns.md` for development guidelines
3. Reference `database-schema.md` for data structure understanding

### **For Feature Development:**

1. Follow patterns in `codebase-patterns.md`
2. Use `asynchronous-api.md` for public API operations; `database-schema.md` is historical
3. Maintain privacy requirements from `project-context.md`

### **For Deployment:**

1. Check `theme-browser-progress.md` for latest feature status
2. Verify privacy compliance per `project-context.md`
3. Run the full current tests/lint/build and documented source/distribution checks

---

**Last Updated:** August 21, 2025  
**Status:** ✅ **COMPLETE & CURRENT**
