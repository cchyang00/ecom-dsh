window.__ModuleLoader__.load({
  id: 'ecom-dsh-workflows',
  factory: () => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    // Workflows UI tab was retired in favor of the conversational `workflow-creator` skill.
    // Backend workflow storage, compiler, and bot tools remain active for agents.
    function apply() {}

    exports.apply = apply
    exports.inject = []
    return module.exports
  },
})
