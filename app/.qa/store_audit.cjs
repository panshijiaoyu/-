"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/react/cjs/react.production.min.js
var require_react_production_min = __commonJS({
  "node_modules/react/cjs/react.production.min.js"(exports2) {
    "use strict";
    var l = Symbol.for("react.element");
    var n = Symbol.for("react.portal");
    var p = Symbol.for("react.fragment");
    var q = Symbol.for("react.strict_mode");
    var r = Symbol.for("react.profiler");
    var t = Symbol.for("react.provider");
    var u = Symbol.for("react.context");
    var v = Symbol.for("react.forward_ref");
    var w = Symbol.for("react.suspense");
    var x = Symbol.for("react.memo");
    var y = Symbol.for("react.lazy");
    var z = Symbol.iterator;
    function A(a) {
      if (null === a || "object" !== typeof a) return null;
      a = z && a[z] || a["@@iterator"];
      return "function" === typeof a ? a : null;
    }
    var B = { isMounted: function() {
      return false;
    }, enqueueForceUpdate: function() {
    }, enqueueReplaceState: function() {
    }, enqueueSetState: function() {
    } };
    var C = Object.assign;
    var D = {};
    function E(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    E.prototype.isReactComponent = {};
    E.prototype.setState = function(a, b) {
      if ("object" !== typeof a && "function" !== typeof a && null != a) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
      this.updater.enqueueSetState(this, a, b, "setState");
    };
    E.prototype.forceUpdate = function(a) {
      this.updater.enqueueForceUpdate(this, a, "forceUpdate");
    };
    function F() {
    }
    F.prototype = E.prototype;
    function G(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    var H = G.prototype = new F();
    H.constructor = G;
    C(H, E.prototype);
    H.isPureReactComponent = true;
    var I = Array.isArray;
    var J = Object.prototype.hasOwnProperty;
    var K = { current: null };
    var L = { key: true, ref: true, __self: true, __source: true };
    function M(a, b, e) {
      var d, c = {}, k = null, h = null;
      if (null != b) for (d in void 0 !== b.ref && (h = b.ref), void 0 !== b.key && (k = "" + b.key), b) J.call(b, d) && !L.hasOwnProperty(d) && (c[d] = b[d]);
      var g = arguments.length - 2;
      if (1 === g) c.children = e;
      else if (1 < g) {
        for (var f = Array(g), m = 0; m < g; m++) f[m] = arguments[m + 2];
        c.children = f;
      }
      if (a && a.defaultProps) for (d in g = a.defaultProps, g) void 0 === c[d] && (c[d] = g[d]);
      return { $$typeof: l, type: a, key: k, ref: h, props: c, _owner: K.current };
    }
    function N(a, b) {
      return { $$typeof: l, type: a.type, key: b, ref: a.ref, props: a.props, _owner: a._owner };
    }
    function O(a) {
      return "object" === typeof a && null !== a && a.$$typeof === l;
    }
    function escape(a) {
      var b = { "=": "=0", ":": "=2" };
      return "$" + a.replace(/[=:]/g, function(a2) {
        return b[a2];
      });
    }
    var P = /\/+/g;
    function Q(a, b) {
      return "object" === typeof a && null !== a && null != a.key ? escape("" + a.key) : b.toString(36);
    }
    function R(a, b, e, d, c) {
      var k = typeof a;
      if ("undefined" === k || "boolean" === k) a = null;
      var h = false;
      if (null === a) h = true;
      else switch (k) {
        case "string":
        case "number":
          h = true;
          break;
        case "object":
          switch (a.$$typeof) {
            case l:
            case n:
              h = true;
          }
      }
      if (h) return h = a, c = c(h), a = "" === d ? "." + Q(h, 0) : d, I(c) ? (e = "", null != a && (e = a.replace(P, "$&/") + "/"), R(c, b, e, "", function(a2) {
        return a2;
      })) : null != c && (O(c) && (c = N(c, e + (!c.key || h && h.key === c.key ? "" : ("" + c.key).replace(P, "$&/") + "/") + a)), b.push(c)), 1;
      h = 0;
      d = "" === d ? "." : d + ":";
      if (I(a)) for (var g = 0; g < a.length; g++) {
        k = a[g];
        var f = d + Q(k, g);
        h += R(k, b, e, f, c);
      }
      else if (f = A(a), "function" === typeof f) for (a = f.call(a), g = 0; !(k = a.next()).done; ) k = k.value, f = d + Q(k, g++), h += R(k, b, e, f, c);
      else if ("object" === k) throw b = String(a), Error("Objects are not valid as a React child (found: " + ("[object Object]" === b ? "object with keys {" + Object.keys(a).join(", ") + "}" : b) + "). If you meant to render a collection of children, use an array instead.");
      return h;
    }
    function S2(a, b, e) {
      if (null == a) return a;
      var d = [], c = 0;
      R(a, d, "", "", function(a2) {
        return b.call(e, a2, c++);
      });
      return d;
    }
    function T(a) {
      if (-1 === a._status) {
        var b = a._result;
        b = b();
        b.then(function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 1, a._result = b2;
        }, function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 2, a._result = b2;
        });
        -1 === a._status && (a._status = 0, a._result = b);
      }
      if (1 === a._status) return a._result.default;
      throw a._result;
    }
    var U = { current: null };
    var V = { transition: null };
    var W = { ReactCurrentDispatcher: U, ReactCurrentBatchConfig: V, ReactCurrentOwner: K };
    function X() {
      throw Error("act(...) is not supported in production builds of React.");
    }
    exports2.Children = { map: S2, forEach: function(a, b, e) {
      S2(a, function() {
        b.apply(this, arguments);
      }, e);
    }, count: function(a) {
      var b = 0;
      S2(a, function() {
        b++;
      });
      return b;
    }, toArray: function(a) {
      return S2(a, function(a2) {
        return a2;
      }) || [];
    }, only: function(a) {
      if (!O(a)) throw Error("React.Children.only expected to receive a single React element child.");
      return a;
    } };
    exports2.Component = E;
    exports2.Fragment = p;
    exports2.Profiler = r;
    exports2.PureComponent = G;
    exports2.StrictMode = q;
    exports2.Suspense = w;
    exports2.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = W;
    exports2.act = X;
    exports2.cloneElement = function(a, b, e) {
      if (null === a || void 0 === a) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + a + ".");
      var d = C({}, a.props), c = a.key, k = a.ref, h = a._owner;
      if (null != b) {
        void 0 !== b.ref && (k = b.ref, h = K.current);
        void 0 !== b.key && (c = "" + b.key);
        if (a.type && a.type.defaultProps) var g = a.type.defaultProps;
        for (f in b) J.call(b, f) && !L.hasOwnProperty(f) && (d[f] = void 0 === b[f] && void 0 !== g ? g[f] : b[f]);
      }
      var f = arguments.length - 2;
      if (1 === f) d.children = e;
      else if (1 < f) {
        g = Array(f);
        for (var m = 0; m < f; m++) g[m] = arguments[m + 2];
        d.children = g;
      }
      return { $$typeof: l, type: a.type, key: c, ref: k, props: d, _owner: h };
    };
    exports2.createContext = function(a) {
      a = { $$typeof: u, _currentValue: a, _currentValue2: a, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null };
      a.Provider = { $$typeof: t, _context: a };
      return a.Consumer = a;
    };
    exports2.createElement = M;
    exports2.createFactory = function(a) {
      var b = M.bind(null, a);
      b.type = a;
      return b;
    };
    exports2.createRef = function() {
      return { current: null };
    };
    exports2.forwardRef = function(a) {
      return { $$typeof: v, render: a };
    };
    exports2.isValidElement = O;
    exports2.lazy = function(a) {
      return { $$typeof: y, _payload: { _status: -1, _result: a }, _init: T };
    };
    exports2.memo = function(a, b) {
      return { $$typeof: x, type: a, compare: void 0 === b ? null : b };
    };
    exports2.startTransition = function(a) {
      var b = V.transition;
      V.transition = {};
      try {
        a();
      } finally {
        V.transition = b;
      }
    };
    exports2.unstable_act = X;
    exports2.useCallback = function(a, b) {
      return U.current.useCallback(a, b);
    };
    exports2.useContext = function(a) {
      return U.current.useContext(a);
    };
    exports2.useDebugValue = function() {
    };
    exports2.useDeferredValue = function(a) {
      return U.current.useDeferredValue(a);
    };
    exports2.useEffect = function(a, b) {
      return U.current.useEffect(a, b);
    };
    exports2.useId = function() {
      return U.current.useId();
    };
    exports2.useImperativeHandle = function(a, b, e) {
      return U.current.useImperativeHandle(a, b, e);
    };
    exports2.useInsertionEffect = function(a, b) {
      return U.current.useInsertionEffect(a, b);
    };
    exports2.useLayoutEffect = function(a, b) {
      return U.current.useLayoutEffect(a, b);
    };
    exports2.useMemo = function(a, b) {
      return U.current.useMemo(a, b);
    };
    exports2.useReducer = function(a, b, e) {
      return U.current.useReducer(a, b, e);
    };
    exports2.useRef = function(a) {
      return U.current.useRef(a);
    };
    exports2.useState = function(a) {
      return U.current.useState(a);
    };
    exports2.useSyncExternalStore = function(a, b, e) {
      return U.current.useSyncExternalStore(a, b, e);
    };
    exports2.useTransition = function() {
      return U.current.useTransition();
    };
    exports2.version = "18.3.1";
  }
});

// node_modules/react/cjs/react.development.js
var require_react_development = __commonJS({
  "node_modules/react/cjs/react.development.js"(exports2, module2) {
    "use strict";
    if (process.env.NODE_ENV !== "production") {
      (function() {
        "use strict";
        if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ !== "undefined" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart === "function") {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(new Error());
        }
        var ReactVersion = "18.3.1";
        var REACT_ELEMENT_TYPE = Symbol.for("react.element");
        var REACT_PORTAL_TYPE = Symbol.for("react.portal");
        var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
        var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
        var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
        var REACT_PROVIDER_TYPE = Symbol.for("react.provider");
        var REACT_CONTEXT_TYPE = Symbol.for("react.context");
        var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
        var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
        var REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list");
        var REACT_MEMO_TYPE = Symbol.for("react.memo");
        var REACT_LAZY_TYPE = Symbol.for("react.lazy");
        var REACT_OFFSCREEN_TYPE = Symbol.for("react.offscreen");
        var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
        var FAUX_ITERATOR_SYMBOL = "@@iterator";
        function getIteratorFn(maybeIterable) {
          if (maybeIterable === null || typeof maybeIterable !== "object") {
            return null;
          }
          var maybeIterator = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable[FAUX_ITERATOR_SYMBOL];
          if (typeof maybeIterator === "function") {
            return maybeIterator;
          }
          return null;
        }
        var ReactCurrentDispatcher = {
          /**
           * @internal
           * @type {ReactComponent}
           */
          current: null
        };
        var ReactCurrentBatchConfig = {
          transition: null
        };
        var ReactCurrentActQueue = {
          current: null,
          // Used to reproduce behavior of `batchedUpdates` in legacy mode.
          isBatchingLegacy: false,
          didScheduleLegacyUpdate: false
        };
        var ReactCurrentOwner = {
          /**
           * @internal
           * @type {ReactComponent}
           */
          current: null
        };
        var ReactDebugCurrentFrame = {};
        var currentExtraStackFrame = null;
        function setExtraStackFrame(stack) {
          {
            currentExtraStackFrame = stack;
          }
        }
        {
          ReactDebugCurrentFrame.setExtraStackFrame = function(stack) {
            {
              currentExtraStackFrame = stack;
            }
          };
          ReactDebugCurrentFrame.getCurrentStack = null;
          ReactDebugCurrentFrame.getStackAddendum = function() {
            var stack = "";
            if (currentExtraStackFrame) {
              stack += currentExtraStackFrame;
            }
            var impl = ReactDebugCurrentFrame.getCurrentStack;
            if (impl) {
              stack += impl() || "";
            }
            return stack;
          };
        }
        var enableScopeAPI = false;
        var enableCacheElement = false;
        var enableTransitionTracing = false;
        var enableLegacyHidden = false;
        var enableDebugTracing = false;
        var ReactSharedInternals = {
          ReactCurrentDispatcher,
          ReactCurrentBatchConfig,
          ReactCurrentOwner
        };
        {
          ReactSharedInternals.ReactDebugCurrentFrame = ReactDebugCurrentFrame;
          ReactSharedInternals.ReactCurrentActQueue = ReactCurrentActQueue;
        }
        function warn(format) {
          {
            {
              for (var _len = arguments.length, args = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
                args[_key - 1] = arguments[_key];
              }
              printWarning("warn", format, args);
            }
          }
        }
        function error(format) {
          {
            {
              for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
                args[_key2 - 1] = arguments[_key2];
              }
              printWarning("error", format, args);
            }
          }
        }
        function printWarning(level, format, args) {
          {
            var ReactDebugCurrentFrame2 = ReactSharedInternals.ReactDebugCurrentFrame;
            var stack = ReactDebugCurrentFrame2.getStackAddendum();
            if (stack !== "") {
              format += "%s";
              args = args.concat([stack]);
            }
            var argsWithFormat = args.map(function(item) {
              return String(item);
            });
            argsWithFormat.unshift("Warning: " + format);
            Function.prototype.apply.call(console[level], console, argsWithFormat);
          }
        }
        var didWarnStateUpdateForUnmountedComponent = {};
        function warnNoop(publicInstance, callerName) {
          {
            var _constructor = publicInstance.constructor;
            var componentName = _constructor && (_constructor.displayName || _constructor.name) || "ReactClass";
            var warningKey = componentName + "." + callerName;
            if (didWarnStateUpdateForUnmountedComponent[warningKey]) {
              return;
            }
            error("Can't call %s on a component that is not yet mounted. This is a no-op, but it might indicate a bug in your application. Instead, assign to `this.state` directly or define a `state = {};` class property with the desired state in the %s component.", callerName, componentName);
            didWarnStateUpdateForUnmountedComponent[warningKey] = true;
          }
        }
        var ReactNoopUpdateQueue = {
          /**
           * Checks whether or not this composite component is mounted.
           * @param {ReactClass} publicInstance The instance we want to test.
           * @return {boolean} True if mounted, false otherwise.
           * @protected
           * @final
           */
          isMounted: function(publicInstance) {
            return false;
          },
          /**
           * Forces an update. This should only be invoked when it is known with
           * certainty that we are **not** in a DOM transaction.
           *
           * You may want to call this when you know that some deeper aspect of the
           * component's state has changed but `setState` was not called.
           *
           * This will not invoke `shouldComponentUpdate`, but it will invoke
           * `componentWillUpdate` and `componentDidUpdate`.
           *
           * @param {ReactClass} publicInstance The instance that should rerender.
           * @param {?function} callback Called after component is updated.
           * @param {?string} callerName name of the calling function in the public API.
           * @internal
           */
          enqueueForceUpdate: function(publicInstance, callback, callerName) {
            warnNoop(publicInstance, "forceUpdate");
          },
          /**
           * Replaces all of the state. Always use this or `setState` to mutate state.
           * You should treat `this.state` as immutable.
           *
           * There is no guarantee that `this.state` will be immediately updated, so
           * accessing `this.state` after calling this method may return the old value.
           *
           * @param {ReactClass} publicInstance The instance that should rerender.
           * @param {object} completeState Next state.
           * @param {?function} callback Called after component is updated.
           * @param {?string} callerName name of the calling function in the public API.
           * @internal
           */
          enqueueReplaceState: function(publicInstance, completeState, callback, callerName) {
            warnNoop(publicInstance, "replaceState");
          },
          /**
           * Sets a subset of the state. This only exists because _pendingState is
           * internal. This provides a merging strategy that is not available to deep
           * properties which is confusing. TODO: Expose pendingState or don't use it
           * during the merge.
           *
           * @param {ReactClass} publicInstance The instance that should rerender.
           * @param {object} partialState Next partial state to be merged with state.
           * @param {?function} callback Called after component is updated.
           * @param {?string} Name of the calling function in the public API.
           * @internal
           */
          enqueueSetState: function(publicInstance, partialState, callback, callerName) {
            warnNoop(publicInstance, "setState");
          }
        };
        var assign = Object.assign;
        var emptyObject = {};
        {
          Object.freeze(emptyObject);
        }
        function Component(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        Component.prototype.isReactComponent = {};
        Component.prototype.setState = function(partialState, callback) {
          if (typeof partialState !== "object" && typeof partialState !== "function" && partialState != null) {
            throw new Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
          }
          this.updater.enqueueSetState(this, partialState, callback, "setState");
        };
        Component.prototype.forceUpdate = function(callback) {
          this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
        };
        {
          var deprecatedAPIs = {
            isMounted: ["isMounted", "Instead, make sure to clean up subscriptions and pending requests in componentWillUnmount to prevent memory leaks."],
            replaceState: ["replaceState", "Refactor your code to use setState instead (see https://github.com/facebook/react/issues/3236)."]
          };
          var defineDeprecationWarning = function(methodName, info) {
            Object.defineProperty(Component.prototype, methodName, {
              get: function() {
                warn("%s(...) is deprecated in plain JavaScript React classes. %s", info[0], info[1]);
                return void 0;
              }
            });
          };
          for (var fnName in deprecatedAPIs) {
            if (deprecatedAPIs.hasOwnProperty(fnName)) {
              defineDeprecationWarning(fnName, deprecatedAPIs[fnName]);
            }
          }
        }
        function ComponentDummy() {
        }
        ComponentDummy.prototype = Component.prototype;
        function PureComponent(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
        pureComponentPrototype.constructor = PureComponent;
        assign(pureComponentPrototype, Component.prototype);
        pureComponentPrototype.isPureReactComponent = true;
        function createRef() {
          var refObject = {
            current: null
          };
          {
            Object.seal(refObject);
          }
          return refObject;
        }
        var isArrayImpl = Array.isArray;
        function isArray(a) {
          return isArrayImpl(a);
        }
        function typeName(value) {
          {
            var hasToStringTag = typeof Symbol === "function" && Symbol.toStringTag;
            var type = hasToStringTag && value[Symbol.toStringTag] || value.constructor.name || "Object";
            return type;
          }
        }
        function willCoercionThrow(value) {
          {
            try {
              testStringCoercion(value);
              return false;
            } catch (e) {
              return true;
            }
          }
        }
        function testStringCoercion(value) {
          return "" + value;
        }
        function checkKeyStringCoercion(value) {
          {
            if (willCoercionThrow(value)) {
              error("The provided key is an unsupported type %s. This value must be coerced to a string before before using it here.", typeName(value));
              return testStringCoercion(value);
            }
          }
        }
        function getWrappedName(outerType, innerType, wrapperName) {
          var displayName = outerType.displayName;
          if (displayName) {
            return displayName;
          }
          var functionName = innerType.displayName || innerType.name || "";
          return functionName !== "" ? wrapperName + "(" + functionName + ")" : wrapperName;
        }
        function getContextName(type) {
          return type.displayName || "Context";
        }
        function getComponentNameFromType(type) {
          if (type == null) {
            return null;
          }
          {
            if (typeof type.tag === "number") {
              error("Received an unexpected object in getComponentNameFromType(). This is likely a bug in React. Please file an issue.");
            }
          }
          if (typeof type === "function") {
            return type.displayName || type.name || null;
          }
          if (typeof type === "string") {
            return type;
          }
          switch (type) {
            case REACT_FRAGMENT_TYPE:
              return "Fragment";
            case REACT_PORTAL_TYPE:
              return "Portal";
            case REACT_PROFILER_TYPE:
              return "Profiler";
            case REACT_STRICT_MODE_TYPE:
              return "StrictMode";
            case REACT_SUSPENSE_TYPE:
              return "Suspense";
            case REACT_SUSPENSE_LIST_TYPE:
              return "SuspenseList";
          }
          if (typeof type === "object") {
            switch (type.$$typeof) {
              case REACT_CONTEXT_TYPE:
                var context = type;
                return getContextName(context) + ".Consumer";
              case REACT_PROVIDER_TYPE:
                var provider = type;
                return getContextName(provider._context) + ".Provider";
              case REACT_FORWARD_REF_TYPE:
                return getWrappedName(type, type.render, "ForwardRef");
              case REACT_MEMO_TYPE:
                var outerName = type.displayName || null;
                if (outerName !== null) {
                  return outerName;
                }
                return getComponentNameFromType(type.type) || "Memo";
              case REACT_LAZY_TYPE: {
                var lazyComponent = type;
                var payload = lazyComponent._payload;
                var init = lazyComponent._init;
                try {
                  return getComponentNameFromType(init(payload));
                } catch (x) {
                  return null;
                }
              }
            }
          }
          return null;
        }
        var hasOwnProperty = Object.prototype.hasOwnProperty;
        var RESERVED_PROPS = {
          key: true,
          ref: true,
          __self: true,
          __source: true
        };
        var specialPropKeyWarningShown, specialPropRefWarningShown, didWarnAboutStringRefs;
        {
          didWarnAboutStringRefs = {};
        }
        function hasValidRef(config) {
          {
            if (hasOwnProperty.call(config, "ref")) {
              var getter = Object.getOwnPropertyDescriptor(config, "ref").get;
              if (getter && getter.isReactWarning) {
                return false;
              }
            }
          }
          return config.ref !== void 0;
        }
        function hasValidKey(config) {
          {
            if (hasOwnProperty.call(config, "key")) {
              var getter = Object.getOwnPropertyDescriptor(config, "key").get;
              if (getter && getter.isReactWarning) {
                return false;
              }
            }
          }
          return config.key !== void 0;
        }
        function defineKeyPropWarningGetter(props, displayName) {
          var warnAboutAccessingKey = function() {
            {
              if (!specialPropKeyWarningShown) {
                specialPropKeyWarningShown = true;
                error("%s: `key` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://reactjs.org/link/special-props)", displayName);
              }
            }
          };
          warnAboutAccessingKey.isReactWarning = true;
          Object.defineProperty(props, "key", {
            get: warnAboutAccessingKey,
            configurable: true
          });
        }
        function defineRefPropWarningGetter(props, displayName) {
          var warnAboutAccessingRef = function() {
            {
              if (!specialPropRefWarningShown) {
                specialPropRefWarningShown = true;
                error("%s: `ref` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://reactjs.org/link/special-props)", displayName);
              }
            }
          };
          warnAboutAccessingRef.isReactWarning = true;
          Object.defineProperty(props, "ref", {
            get: warnAboutAccessingRef,
            configurable: true
          });
        }
        function warnIfStringRefCannotBeAutoConverted(config) {
          {
            if (typeof config.ref === "string" && ReactCurrentOwner.current && config.__self && ReactCurrentOwner.current.stateNode !== config.__self) {
              var componentName = getComponentNameFromType(ReactCurrentOwner.current.type);
              if (!didWarnAboutStringRefs[componentName]) {
                error('Component "%s" contains the string ref "%s". Support for string refs will be removed in a future major release. This case cannot be automatically converted to an arrow function. We ask you to manually fix this case by using useRef() or createRef() instead. Learn more about using refs safely here: https://reactjs.org/link/strict-mode-string-ref', componentName, config.ref);
                didWarnAboutStringRefs[componentName] = true;
              }
            }
          }
        }
        var ReactElement = function(type, key, ref, self, source, owner, props) {
          var element = {
            // This tag allows us to uniquely identify this as a React Element
            $$typeof: REACT_ELEMENT_TYPE,
            // Built-in properties that belong on the element
            type,
            key,
            ref,
            props,
            // Record the component responsible for creating this element.
            _owner: owner
          };
          {
            element._store = {};
            Object.defineProperty(element._store, "validated", {
              configurable: false,
              enumerable: false,
              writable: true,
              value: false
            });
            Object.defineProperty(element, "_self", {
              configurable: false,
              enumerable: false,
              writable: false,
              value: self
            });
            Object.defineProperty(element, "_source", {
              configurable: false,
              enumerable: false,
              writable: false,
              value: source
            });
            if (Object.freeze) {
              Object.freeze(element.props);
              Object.freeze(element);
            }
          }
          return element;
        };
        function createElement(type, config, children) {
          var propName;
          var props = {};
          var key = null;
          var ref = null;
          var self = null;
          var source = null;
          if (config != null) {
            if (hasValidRef(config)) {
              ref = config.ref;
              {
                warnIfStringRefCannotBeAutoConverted(config);
              }
            }
            if (hasValidKey(config)) {
              {
                checkKeyStringCoercion(config.key);
              }
              key = "" + config.key;
            }
            self = config.__self === void 0 ? null : config.__self;
            source = config.__source === void 0 ? null : config.__source;
            for (propName in config) {
              if (hasOwnProperty.call(config, propName) && !RESERVED_PROPS.hasOwnProperty(propName)) {
                props[propName] = config[propName];
              }
            }
          }
          var childrenLength = arguments.length - 2;
          if (childrenLength === 1) {
            props.children = children;
          } else if (childrenLength > 1) {
            var childArray = Array(childrenLength);
            for (var i = 0; i < childrenLength; i++) {
              childArray[i] = arguments[i + 2];
            }
            {
              if (Object.freeze) {
                Object.freeze(childArray);
              }
            }
            props.children = childArray;
          }
          if (type && type.defaultProps) {
            var defaultProps = type.defaultProps;
            for (propName in defaultProps) {
              if (props[propName] === void 0) {
                props[propName] = defaultProps[propName];
              }
            }
          }
          {
            if (key || ref) {
              var displayName = typeof type === "function" ? type.displayName || type.name || "Unknown" : type;
              if (key) {
                defineKeyPropWarningGetter(props, displayName);
              }
              if (ref) {
                defineRefPropWarningGetter(props, displayName);
              }
            }
          }
          return ReactElement(type, key, ref, self, source, ReactCurrentOwner.current, props);
        }
        function cloneAndReplaceKey(oldElement, newKey) {
          var newElement = ReactElement(oldElement.type, newKey, oldElement.ref, oldElement._self, oldElement._source, oldElement._owner, oldElement.props);
          return newElement;
        }
        function cloneElement(element, config, children) {
          if (element === null || element === void 0) {
            throw new Error("React.cloneElement(...): The argument must be a React element, but you passed " + element + ".");
          }
          var propName;
          var props = assign({}, element.props);
          var key = element.key;
          var ref = element.ref;
          var self = element._self;
          var source = element._source;
          var owner = element._owner;
          if (config != null) {
            if (hasValidRef(config)) {
              ref = config.ref;
              owner = ReactCurrentOwner.current;
            }
            if (hasValidKey(config)) {
              {
                checkKeyStringCoercion(config.key);
              }
              key = "" + config.key;
            }
            var defaultProps;
            if (element.type && element.type.defaultProps) {
              defaultProps = element.type.defaultProps;
            }
            for (propName in config) {
              if (hasOwnProperty.call(config, propName) && !RESERVED_PROPS.hasOwnProperty(propName)) {
                if (config[propName] === void 0 && defaultProps !== void 0) {
                  props[propName] = defaultProps[propName];
                } else {
                  props[propName] = config[propName];
                }
              }
            }
          }
          var childrenLength = arguments.length - 2;
          if (childrenLength === 1) {
            props.children = children;
          } else if (childrenLength > 1) {
            var childArray = Array(childrenLength);
            for (var i = 0; i < childrenLength; i++) {
              childArray[i] = arguments[i + 2];
            }
            props.children = childArray;
          }
          return ReactElement(element.type, key, ref, self, source, owner, props);
        }
        function isValidElement(object) {
          return typeof object === "object" && object !== null && object.$$typeof === REACT_ELEMENT_TYPE;
        }
        var SEPARATOR = ".";
        var SUBSEPARATOR = ":";
        function escape(key) {
          var escapeRegex = /[=:]/g;
          var escaperLookup = {
            "=": "=0",
            ":": "=2"
          };
          var escapedString = key.replace(escapeRegex, function(match) {
            return escaperLookup[match];
          });
          return "$" + escapedString;
        }
        var didWarnAboutMaps = false;
        var userProvidedKeyEscapeRegex = /\/+/g;
        function escapeUserProvidedKey(text) {
          return text.replace(userProvidedKeyEscapeRegex, "$&/");
        }
        function getElementKey(element, index) {
          if (typeof element === "object" && element !== null && element.key != null) {
            {
              checkKeyStringCoercion(element.key);
            }
            return escape("" + element.key);
          }
          return index.toString(36);
        }
        function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
          var type = typeof children;
          if (type === "undefined" || type === "boolean") {
            children = null;
          }
          var invokeCallback = false;
          if (children === null) {
            invokeCallback = true;
          } else {
            switch (type) {
              case "string":
              case "number":
                invokeCallback = true;
                break;
              case "object":
                switch (children.$$typeof) {
                  case REACT_ELEMENT_TYPE:
                  case REACT_PORTAL_TYPE:
                    invokeCallback = true;
                }
            }
          }
          if (invokeCallback) {
            var _child = children;
            var mappedChild = callback(_child);
            var childKey = nameSoFar === "" ? SEPARATOR + getElementKey(_child, 0) : nameSoFar;
            if (isArray(mappedChild)) {
              var escapedChildKey = "";
              if (childKey != null) {
                escapedChildKey = escapeUserProvidedKey(childKey) + "/";
              }
              mapIntoArray(mappedChild, array, escapedChildKey, "", function(c) {
                return c;
              });
            } else if (mappedChild != null) {
              if (isValidElement(mappedChild)) {
                {
                  if (mappedChild.key && (!_child || _child.key !== mappedChild.key)) {
                    checkKeyStringCoercion(mappedChild.key);
                  }
                }
                mappedChild = cloneAndReplaceKey(
                  mappedChild,
                  // Keep both the (mapped) and old keys if they differ, just as
                  // traverseAllChildren used to do for objects as children
                  escapedPrefix + // $FlowFixMe Flow incorrectly thinks React.Portal doesn't have a key
                  (mappedChild.key && (!_child || _child.key !== mappedChild.key) ? (
                    // $FlowFixMe Flow incorrectly thinks existing element's key can be a number
                    // eslint-disable-next-line react-internal/safe-string-coercion
                    escapeUserProvidedKey("" + mappedChild.key) + "/"
                  ) : "") + childKey
                );
              }
              array.push(mappedChild);
            }
            return 1;
          }
          var child;
          var nextName;
          var subtreeCount = 0;
          var nextNamePrefix = nameSoFar === "" ? SEPARATOR : nameSoFar + SUBSEPARATOR;
          if (isArray(children)) {
            for (var i = 0; i < children.length; i++) {
              child = children[i];
              nextName = nextNamePrefix + getElementKey(child, i);
              subtreeCount += mapIntoArray(child, array, escapedPrefix, nextName, callback);
            }
          } else {
            var iteratorFn = getIteratorFn(children);
            if (typeof iteratorFn === "function") {
              var iterableChildren = children;
              {
                if (iteratorFn === iterableChildren.entries) {
                  if (!didWarnAboutMaps) {
                    warn("Using Maps as children is not supported. Use an array of keyed ReactElements instead.");
                  }
                  didWarnAboutMaps = true;
                }
              }
              var iterator = iteratorFn.call(iterableChildren);
              var step;
              var ii = 0;
              while (!(step = iterator.next()).done) {
                child = step.value;
                nextName = nextNamePrefix + getElementKey(child, ii++);
                subtreeCount += mapIntoArray(child, array, escapedPrefix, nextName, callback);
              }
            } else if (type === "object") {
              var childrenString = String(children);
              throw new Error("Objects are not valid as a React child (found: " + (childrenString === "[object Object]" ? "object with keys {" + Object.keys(children).join(", ") + "}" : childrenString) + "). If you meant to render a collection of children, use an array instead.");
            }
          }
          return subtreeCount;
        }
        function mapChildren(children, func, context) {
          if (children == null) {
            return children;
          }
          var result = [];
          var count = 0;
          mapIntoArray(children, result, "", "", function(child) {
            return func.call(context, child, count++);
          });
          return result;
        }
        function countChildren(children) {
          var n = 0;
          mapChildren(children, function() {
            n++;
          });
          return n;
        }
        function forEachChildren(children, forEachFunc, forEachContext) {
          mapChildren(children, function() {
            forEachFunc.apply(this, arguments);
          }, forEachContext);
        }
        function toArray(children) {
          return mapChildren(children, function(child) {
            return child;
          }) || [];
        }
        function onlyChild(children) {
          if (!isValidElement(children)) {
            throw new Error("React.Children.only expected to receive a single React element child.");
          }
          return children;
        }
        function createContext(defaultValue) {
          var context = {
            $$typeof: REACT_CONTEXT_TYPE,
            // As a workaround to support multiple concurrent renderers, we categorize
            // some renderers as primary and others as secondary. We only expect
            // there to be two concurrent renderers at most: React Native (primary) and
            // Fabric (secondary); React DOM (primary) and React ART (secondary).
            // Secondary renderers store their context values on separate fields.
            _currentValue: defaultValue,
            _currentValue2: defaultValue,
            // Used to track how many concurrent renderers this context currently
            // supports within in a single renderer. Such as parallel server rendering.
            _threadCount: 0,
            // These are circular
            Provider: null,
            Consumer: null,
            // Add these to use same hidden class in VM as ServerContext
            _defaultValue: null,
            _globalName: null
          };
          context.Provider = {
            $$typeof: REACT_PROVIDER_TYPE,
            _context: context
          };
          var hasWarnedAboutUsingNestedContextConsumers = false;
          var hasWarnedAboutUsingConsumerProvider = false;
          var hasWarnedAboutDisplayNameOnConsumer = false;
          {
            var Consumer = {
              $$typeof: REACT_CONTEXT_TYPE,
              _context: context
            };
            Object.defineProperties(Consumer, {
              Provider: {
                get: function() {
                  if (!hasWarnedAboutUsingConsumerProvider) {
                    hasWarnedAboutUsingConsumerProvider = true;
                    error("Rendering <Context.Consumer.Provider> is not supported and will be removed in a future major release. Did you mean to render <Context.Provider> instead?");
                  }
                  return context.Provider;
                },
                set: function(_Provider) {
                  context.Provider = _Provider;
                }
              },
              _currentValue: {
                get: function() {
                  return context._currentValue;
                },
                set: function(_currentValue) {
                  context._currentValue = _currentValue;
                }
              },
              _currentValue2: {
                get: function() {
                  return context._currentValue2;
                },
                set: function(_currentValue2) {
                  context._currentValue2 = _currentValue2;
                }
              },
              _threadCount: {
                get: function() {
                  return context._threadCount;
                },
                set: function(_threadCount) {
                  context._threadCount = _threadCount;
                }
              },
              Consumer: {
                get: function() {
                  if (!hasWarnedAboutUsingNestedContextConsumers) {
                    hasWarnedAboutUsingNestedContextConsumers = true;
                    error("Rendering <Context.Consumer.Consumer> is not supported and will be removed in a future major release. Did you mean to render <Context.Consumer> instead?");
                  }
                  return context.Consumer;
                }
              },
              displayName: {
                get: function() {
                  return context.displayName;
                },
                set: function(displayName) {
                  if (!hasWarnedAboutDisplayNameOnConsumer) {
                    warn("Setting `displayName` on Context.Consumer has no effect. You should set it directly on the context with Context.displayName = '%s'.", displayName);
                    hasWarnedAboutDisplayNameOnConsumer = true;
                  }
                }
              }
            });
            context.Consumer = Consumer;
          }
          {
            context._currentRenderer = null;
            context._currentRenderer2 = null;
          }
          return context;
        }
        var Uninitialized = -1;
        var Pending = 0;
        var Resolved = 1;
        var Rejected = 2;
        function lazyInitializer(payload) {
          if (payload._status === Uninitialized) {
            var ctor = payload._result;
            var thenable = ctor();
            thenable.then(function(moduleObject2) {
              if (payload._status === Pending || payload._status === Uninitialized) {
                var resolved = payload;
                resolved._status = Resolved;
                resolved._result = moduleObject2;
              }
            }, function(error2) {
              if (payload._status === Pending || payload._status === Uninitialized) {
                var rejected = payload;
                rejected._status = Rejected;
                rejected._result = error2;
              }
            });
            if (payload._status === Uninitialized) {
              var pending = payload;
              pending._status = Pending;
              pending._result = thenable;
            }
          }
          if (payload._status === Resolved) {
            var moduleObject = payload._result;
            {
              if (moduleObject === void 0) {
                error("lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))\n\nDid you accidentally put curly braces around the import?", moduleObject);
              }
            }
            {
              if (!("default" in moduleObject)) {
                error("lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))", moduleObject);
              }
            }
            return moduleObject.default;
          } else {
            throw payload._result;
          }
        }
        function lazy(ctor) {
          var payload = {
            // We use these fields to store the result.
            _status: Uninitialized,
            _result: ctor
          };
          var lazyType = {
            $$typeof: REACT_LAZY_TYPE,
            _payload: payload,
            _init: lazyInitializer
          };
          {
            var defaultProps;
            var propTypes;
            Object.defineProperties(lazyType, {
              defaultProps: {
                configurable: true,
                get: function() {
                  return defaultProps;
                },
                set: function(newDefaultProps) {
                  error("React.lazy(...): It is not supported to assign `defaultProps` to a lazy component import. Either specify them where the component is defined, or create a wrapping component around it.");
                  defaultProps = newDefaultProps;
                  Object.defineProperty(lazyType, "defaultProps", {
                    enumerable: true
                  });
                }
              },
              propTypes: {
                configurable: true,
                get: function() {
                  return propTypes;
                },
                set: function(newPropTypes) {
                  error("React.lazy(...): It is not supported to assign `propTypes` to a lazy component import. Either specify them where the component is defined, or create a wrapping component around it.");
                  propTypes = newPropTypes;
                  Object.defineProperty(lazyType, "propTypes", {
                    enumerable: true
                  });
                }
              }
            });
          }
          return lazyType;
        }
        function forwardRef(render) {
          {
            if (render != null && render.$$typeof === REACT_MEMO_TYPE) {
              error("forwardRef requires a render function but received a `memo` component. Instead of forwardRef(memo(...)), use memo(forwardRef(...)).");
            } else if (typeof render !== "function") {
              error("forwardRef requires a render function but was given %s.", render === null ? "null" : typeof render);
            } else {
              if (render.length !== 0 && render.length !== 2) {
                error("forwardRef render functions accept exactly two parameters: props and ref. %s", render.length === 1 ? "Did you forget to use the ref parameter?" : "Any additional parameter will be undefined.");
              }
            }
            if (render != null) {
              if (render.defaultProps != null || render.propTypes != null) {
                error("forwardRef render functions do not support propTypes or defaultProps. Did you accidentally pass a React component?");
              }
            }
          }
          var elementType = {
            $$typeof: REACT_FORWARD_REF_TYPE,
            render
          };
          {
            var ownName;
            Object.defineProperty(elementType, "displayName", {
              enumerable: false,
              configurable: true,
              get: function() {
                return ownName;
              },
              set: function(name) {
                ownName = name;
                if (!render.name && !render.displayName) {
                  render.displayName = name;
                }
              }
            });
          }
          return elementType;
        }
        var REACT_MODULE_REFERENCE;
        {
          REACT_MODULE_REFERENCE = Symbol.for("react.module.reference");
        }
        function isValidElementType(type) {
          if (typeof type === "string" || typeof type === "function") {
            return true;
          }
          if (type === REACT_FRAGMENT_TYPE || type === REACT_PROFILER_TYPE || enableDebugTracing || type === REACT_STRICT_MODE_TYPE || type === REACT_SUSPENSE_TYPE || type === REACT_SUSPENSE_LIST_TYPE || enableLegacyHidden || type === REACT_OFFSCREEN_TYPE || enableScopeAPI || enableCacheElement || enableTransitionTracing) {
            return true;
          }
          if (typeof type === "object" && type !== null) {
            if (type.$$typeof === REACT_LAZY_TYPE || type.$$typeof === REACT_MEMO_TYPE || type.$$typeof === REACT_PROVIDER_TYPE || type.$$typeof === REACT_CONTEXT_TYPE || type.$$typeof === REACT_FORWARD_REF_TYPE || // This needs to include all possible module reference object
            // types supported by any Flight configuration anywhere since
            // we don't know which Flight build this will end up being used
            // with.
            type.$$typeof === REACT_MODULE_REFERENCE || type.getModuleId !== void 0) {
              return true;
            }
          }
          return false;
        }
        function memo(type, compare) {
          {
            if (!isValidElementType(type)) {
              error("memo: The first argument must be a component. Instead received: %s", type === null ? "null" : typeof type);
            }
          }
          var elementType = {
            $$typeof: REACT_MEMO_TYPE,
            type,
            compare: compare === void 0 ? null : compare
          };
          {
            var ownName;
            Object.defineProperty(elementType, "displayName", {
              enumerable: false,
              configurable: true,
              get: function() {
                return ownName;
              },
              set: function(name) {
                ownName = name;
                if (!type.name && !type.displayName) {
                  type.displayName = name;
                }
              }
            });
          }
          return elementType;
        }
        function resolveDispatcher() {
          var dispatcher = ReactCurrentDispatcher.current;
          {
            if (dispatcher === null) {
              error("Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://reactjs.org/link/invalid-hook-call for tips about how to debug and fix this problem.");
            }
          }
          return dispatcher;
        }
        function useContext(Context) {
          var dispatcher = resolveDispatcher();
          {
            if (Context._context !== void 0) {
              var realContext = Context._context;
              if (realContext.Consumer === Context) {
                error("Calling useContext(Context.Consumer) is not supported, may cause bugs, and will be removed in a future major release. Did you mean to call useContext(Context) instead?");
              } else if (realContext.Provider === Context) {
                error("Calling useContext(Context.Provider) is not supported. Did you mean to call useContext(Context) instead?");
              }
            }
          }
          return dispatcher.useContext(Context);
        }
        function useState(initialState) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useState(initialState);
        }
        function useReducer(reducer, initialArg, init) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useReducer(reducer, initialArg, init);
        }
        function useRef(initialValue) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useRef(initialValue);
        }
        function useEffect(create2, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useEffect(create2, deps);
        }
        function useInsertionEffect(create2, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useInsertionEffect(create2, deps);
        }
        function useLayoutEffect(create2, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useLayoutEffect(create2, deps);
        }
        function useCallback(callback, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useCallback(callback, deps);
        }
        function useMemo(create2, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useMemo(create2, deps);
        }
        function useImperativeHandle(ref, create2, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useImperativeHandle(ref, create2, deps);
        }
        function useDebugValue2(value, formatterFn) {
          {
            var dispatcher = resolveDispatcher();
            return dispatcher.useDebugValue(value, formatterFn);
          }
        }
        function useTransition() {
          var dispatcher = resolveDispatcher();
          return dispatcher.useTransition();
        }
        function useDeferredValue(value) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useDeferredValue(value);
        }
        function useId() {
          var dispatcher = resolveDispatcher();
          return dispatcher.useId();
        }
        function useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
        }
        var disabledDepth = 0;
        var prevLog;
        var prevInfo;
        var prevWarn;
        var prevError;
        var prevGroup;
        var prevGroupCollapsed;
        var prevGroupEnd;
        function disabledLog() {
        }
        disabledLog.__reactDisabledLog = true;
        function disableLogs() {
          {
            if (disabledDepth === 0) {
              prevLog = console.log;
              prevInfo = console.info;
              prevWarn = console.warn;
              prevError = console.error;
              prevGroup = console.group;
              prevGroupCollapsed = console.groupCollapsed;
              prevGroupEnd = console.groupEnd;
              var props = {
                configurable: true,
                enumerable: true,
                value: disabledLog,
                writable: true
              };
              Object.defineProperties(console, {
                info: props,
                log: props,
                warn: props,
                error: props,
                group: props,
                groupCollapsed: props,
                groupEnd: props
              });
            }
            disabledDepth++;
          }
        }
        function reenableLogs() {
          {
            disabledDepth--;
            if (disabledDepth === 0) {
              var props = {
                configurable: true,
                enumerable: true,
                writable: true
              };
              Object.defineProperties(console, {
                log: assign({}, props, {
                  value: prevLog
                }),
                info: assign({}, props, {
                  value: prevInfo
                }),
                warn: assign({}, props, {
                  value: prevWarn
                }),
                error: assign({}, props, {
                  value: prevError
                }),
                group: assign({}, props, {
                  value: prevGroup
                }),
                groupCollapsed: assign({}, props, {
                  value: prevGroupCollapsed
                }),
                groupEnd: assign({}, props, {
                  value: prevGroupEnd
                })
              });
            }
            if (disabledDepth < 0) {
              error("disabledDepth fell below zero. This is a bug in React. Please file an issue.");
            }
          }
        }
        var ReactCurrentDispatcher$1 = ReactSharedInternals.ReactCurrentDispatcher;
        var prefix;
        function describeBuiltInComponentFrame(name, source, ownerFn) {
          {
            if (prefix === void 0) {
              try {
                throw Error();
              } catch (x) {
                var match = x.stack.trim().match(/\n( *(at )?)/);
                prefix = match && match[1] || "";
              }
            }
            return "\n" + prefix + name;
          }
        }
        var reentry = false;
        var componentFrameCache;
        {
          var PossiblyWeakMap = typeof WeakMap === "function" ? WeakMap : Map;
          componentFrameCache = new PossiblyWeakMap();
        }
        function describeNativeComponentFrame(fn, construct) {
          if (!fn || reentry) {
            return "";
          }
          {
            var frame = componentFrameCache.get(fn);
            if (frame !== void 0) {
              return frame;
            }
          }
          var control;
          reentry = true;
          var previousPrepareStackTrace = Error.prepareStackTrace;
          Error.prepareStackTrace = void 0;
          var previousDispatcher;
          {
            previousDispatcher = ReactCurrentDispatcher$1.current;
            ReactCurrentDispatcher$1.current = null;
            disableLogs();
          }
          try {
            if (construct) {
              var Fake = function() {
                throw Error();
              };
              Object.defineProperty(Fake.prototype, "props", {
                set: function() {
                  throw Error();
                }
              });
              if (typeof Reflect === "object" && Reflect.construct) {
                try {
                  Reflect.construct(Fake, []);
                } catch (x) {
                  control = x;
                }
                Reflect.construct(fn, [], Fake);
              } else {
                try {
                  Fake.call();
                } catch (x) {
                  control = x;
                }
                fn.call(Fake.prototype);
              }
            } else {
              try {
                throw Error();
              } catch (x) {
                control = x;
              }
              fn();
            }
          } catch (sample) {
            if (sample && control && typeof sample.stack === "string") {
              var sampleLines = sample.stack.split("\n");
              var controlLines = control.stack.split("\n");
              var s = sampleLines.length - 1;
              var c = controlLines.length - 1;
              while (s >= 1 && c >= 0 && sampleLines[s] !== controlLines[c]) {
                c--;
              }
              for (; s >= 1 && c >= 0; s--, c--) {
                if (sampleLines[s] !== controlLines[c]) {
                  if (s !== 1 || c !== 1) {
                    do {
                      s--;
                      c--;
                      if (c < 0 || sampleLines[s] !== controlLines[c]) {
                        var _frame = "\n" + sampleLines[s].replace(" at new ", " at ");
                        if (fn.displayName && _frame.includes("<anonymous>")) {
                          _frame = _frame.replace("<anonymous>", fn.displayName);
                        }
                        {
                          if (typeof fn === "function") {
                            componentFrameCache.set(fn, _frame);
                          }
                        }
                        return _frame;
                      }
                    } while (s >= 1 && c >= 0);
                  }
                  break;
                }
              }
            }
          } finally {
            reentry = false;
            {
              ReactCurrentDispatcher$1.current = previousDispatcher;
              reenableLogs();
            }
            Error.prepareStackTrace = previousPrepareStackTrace;
          }
          var name = fn ? fn.displayName || fn.name : "";
          var syntheticFrame = name ? describeBuiltInComponentFrame(name) : "";
          {
            if (typeof fn === "function") {
              componentFrameCache.set(fn, syntheticFrame);
            }
          }
          return syntheticFrame;
        }
        function describeFunctionComponentFrame(fn, source, ownerFn) {
          {
            return describeNativeComponentFrame(fn, false);
          }
        }
        function shouldConstruct(Component2) {
          var prototype = Component2.prototype;
          return !!(prototype && prototype.isReactComponent);
        }
        function describeUnknownElementTypeFrameInDEV(type, source, ownerFn) {
          if (type == null) {
            return "";
          }
          if (typeof type === "function") {
            {
              return describeNativeComponentFrame(type, shouldConstruct(type));
            }
          }
          if (typeof type === "string") {
            return describeBuiltInComponentFrame(type);
          }
          switch (type) {
            case REACT_SUSPENSE_TYPE:
              return describeBuiltInComponentFrame("Suspense");
            case REACT_SUSPENSE_LIST_TYPE:
              return describeBuiltInComponentFrame("SuspenseList");
          }
          if (typeof type === "object") {
            switch (type.$$typeof) {
              case REACT_FORWARD_REF_TYPE:
                return describeFunctionComponentFrame(type.render);
              case REACT_MEMO_TYPE:
                return describeUnknownElementTypeFrameInDEV(type.type, source, ownerFn);
              case REACT_LAZY_TYPE: {
                var lazyComponent = type;
                var payload = lazyComponent._payload;
                var init = lazyComponent._init;
                try {
                  return describeUnknownElementTypeFrameInDEV(init(payload), source, ownerFn);
                } catch (x) {
                }
              }
            }
          }
          return "";
        }
        var loggedTypeFailures = {};
        var ReactDebugCurrentFrame$1 = ReactSharedInternals.ReactDebugCurrentFrame;
        function setCurrentlyValidatingElement(element) {
          {
            if (element) {
              var owner = element._owner;
              var stack = describeUnknownElementTypeFrameInDEV(element.type, element._source, owner ? owner.type : null);
              ReactDebugCurrentFrame$1.setExtraStackFrame(stack);
            } else {
              ReactDebugCurrentFrame$1.setExtraStackFrame(null);
            }
          }
        }
        function checkPropTypes(typeSpecs, values, location, componentName, element) {
          {
            var has = Function.call.bind(hasOwnProperty);
            for (var typeSpecName in typeSpecs) {
              if (has(typeSpecs, typeSpecName)) {
                var error$1 = void 0;
                try {
                  if (typeof typeSpecs[typeSpecName] !== "function") {
                    var err = Error((componentName || "React class") + ": " + location + " type `" + typeSpecName + "` is invalid; it must be a function, usually from the `prop-types` package, but received `" + typeof typeSpecs[typeSpecName] + "`.This often happens because of typos such as `PropTypes.function` instead of `PropTypes.func`.");
                    err.name = "Invariant Violation";
                    throw err;
                  }
                  error$1 = typeSpecs[typeSpecName](values, typeSpecName, componentName, location, null, "SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED");
                } catch (ex) {
                  error$1 = ex;
                }
                if (error$1 && !(error$1 instanceof Error)) {
                  setCurrentlyValidatingElement(element);
                  error("%s: type specification of %s `%s` is invalid; the type checker function must return `null` or an `Error` but returned a %s. You may have forgotten to pass an argument to the type checker creator (arrayOf, instanceOf, objectOf, oneOf, oneOfType, and shape all require an argument).", componentName || "React class", location, typeSpecName, typeof error$1);
                  setCurrentlyValidatingElement(null);
                }
                if (error$1 instanceof Error && !(error$1.message in loggedTypeFailures)) {
                  loggedTypeFailures[error$1.message] = true;
                  setCurrentlyValidatingElement(element);
                  error("Failed %s type: %s", location, error$1.message);
                  setCurrentlyValidatingElement(null);
                }
              }
            }
          }
        }
        function setCurrentlyValidatingElement$1(element) {
          {
            if (element) {
              var owner = element._owner;
              var stack = describeUnknownElementTypeFrameInDEV(element.type, element._source, owner ? owner.type : null);
              setExtraStackFrame(stack);
            } else {
              setExtraStackFrame(null);
            }
          }
        }
        var propTypesMisspellWarningShown;
        {
          propTypesMisspellWarningShown = false;
        }
        function getDeclarationErrorAddendum() {
          if (ReactCurrentOwner.current) {
            var name = getComponentNameFromType(ReactCurrentOwner.current.type);
            if (name) {
              return "\n\nCheck the render method of `" + name + "`.";
            }
          }
          return "";
        }
        function getSourceInfoErrorAddendum(source) {
          if (source !== void 0) {
            var fileName = source.fileName.replace(/^.*[\\\/]/, "");
            var lineNumber = source.lineNumber;
            return "\n\nCheck your code at " + fileName + ":" + lineNumber + ".";
          }
          return "";
        }
        function getSourceInfoErrorAddendumForProps(elementProps) {
          if (elementProps !== null && elementProps !== void 0) {
            return getSourceInfoErrorAddendum(elementProps.__source);
          }
          return "";
        }
        var ownerHasKeyUseWarning = {};
        function getCurrentComponentErrorInfo(parentType) {
          var info = getDeclarationErrorAddendum();
          if (!info) {
            var parentName = typeof parentType === "string" ? parentType : parentType.displayName || parentType.name;
            if (parentName) {
              info = "\n\nCheck the top-level render call using <" + parentName + ">.";
            }
          }
          return info;
        }
        function validateExplicitKey(element, parentType) {
          if (!element._store || element._store.validated || element.key != null) {
            return;
          }
          element._store.validated = true;
          var currentComponentErrorInfo = getCurrentComponentErrorInfo(parentType);
          if (ownerHasKeyUseWarning[currentComponentErrorInfo]) {
            return;
          }
          ownerHasKeyUseWarning[currentComponentErrorInfo] = true;
          var childOwner = "";
          if (element && element._owner && element._owner !== ReactCurrentOwner.current) {
            childOwner = " It was passed a child from " + getComponentNameFromType(element._owner.type) + ".";
          }
          {
            setCurrentlyValidatingElement$1(element);
            error('Each child in a list should have a unique "key" prop.%s%s See https://reactjs.org/link/warning-keys for more information.', currentComponentErrorInfo, childOwner);
            setCurrentlyValidatingElement$1(null);
          }
        }
        function validateChildKeys(node, parentType) {
          if (typeof node !== "object") {
            return;
          }
          if (isArray(node)) {
            for (var i = 0; i < node.length; i++) {
              var child = node[i];
              if (isValidElement(child)) {
                validateExplicitKey(child, parentType);
              }
            }
          } else if (isValidElement(node)) {
            if (node._store) {
              node._store.validated = true;
            }
          } else if (node) {
            var iteratorFn = getIteratorFn(node);
            if (typeof iteratorFn === "function") {
              if (iteratorFn !== node.entries) {
                var iterator = iteratorFn.call(node);
                var step;
                while (!(step = iterator.next()).done) {
                  if (isValidElement(step.value)) {
                    validateExplicitKey(step.value, parentType);
                  }
                }
              }
            }
          }
        }
        function validatePropTypes(element) {
          {
            var type = element.type;
            if (type === null || type === void 0 || typeof type === "string") {
              return;
            }
            var propTypes;
            if (typeof type === "function") {
              propTypes = type.propTypes;
            } else if (typeof type === "object" && (type.$$typeof === REACT_FORWARD_REF_TYPE || // Note: Memo only checks outer props here.
            // Inner props are checked in the reconciler.
            type.$$typeof === REACT_MEMO_TYPE)) {
              propTypes = type.propTypes;
            } else {
              return;
            }
            if (propTypes) {
              var name = getComponentNameFromType(type);
              checkPropTypes(propTypes, element.props, "prop", name, element);
            } else if (type.PropTypes !== void 0 && !propTypesMisspellWarningShown) {
              propTypesMisspellWarningShown = true;
              var _name = getComponentNameFromType(type);
              error("Component %s declared `PropTypes` instead of `propTypes`. Did you misspell the property assignment?", _name || "Unknown");
            }
            if (typeof type.getDefaultProps === "function" && !type.getDefaultProps.isReactClassApproved) {
              error("getDefaultProps is only used on classic React.createClass definitions. Use a static property named `defaultProps` instead.");
            }
          }
        }
        function validateFragmentProps(fragment) {
          {
            var keys = Object.keys(fragment.props);
            for (var i = 0; i < keys.length; i++) {
              var key = keys[i];
              if (key !== "children" && key !== "key") {
                setCurrentlyValidatingElement$1(fragment);
                error("Invalid prop `%s` supplied to `React.Fragment`. React.Fragment can only have `key` and `children` props.", key);
                setCurrentlyValidatingElement$1(null);
                break;
              }
            }
            if (fragment.ref !== null) {
              setCurrentlyValidatingElement$1(fragment);
              error("Invalid attribute `ref` supplied to `React.Fragment`.");
              setCurrentlyValidatingElement$1(null);
            }
          }
        }
        function createElementWithValidation(type, props, children) {
          var validType = isValidElementType(type);
          if (!validType) {
            var info = "";
            if (type === void 0 || typeof type === "object" && type !== null && Object.keys(type).length === 0) {
              info += " You likely forgot to export your component from the file it's defined in, or you might have mixed up default and named imports.";
            }
            var sourceInfo = getSourceInfoErrorAddendumForProps(props);
            if (sourceInfo) {
              info += sourceInfo;
            } else {
              info += getDeclarationErrorAddendum();
            }
            var typeString;
            if (type === null) {
              typeString = "null";
            } else if (isArray(type)) {
              typeString = "array";
            } else if (type !== void 0 && type.$$typeof === REACT_ELEMENT_TYPE) {
              typeString = "<" + (getComponentNameFromType(type.type) || "Unknown") + " />";
              info = " Did you accidentally export a JSX literal instead of a component?";
            } else {
              typeString = typeof type;
            }
            {
              error("React.createElement: type is invalid -- expected a string (for built-in components) or a class/function (for composite components) but got: %s.%s", typeString, info);
            }
          }
          var element = createElement.apply(this, arguments);
          if (element == null) {
            return element;
          }
          if (validType) {
            for (var i = 2; i < arguments.length; i++) {
              validateChildKeys(arguments[i], type);
            }
          }
          if (type === REACT_FRAGMENT_TYPE) {
            validateFragmentProps(element);
          } else {
            validatePropTypes(element);
          }
          return element;
        }
        var didWarnAboutDeprecatedCreateFactory = false;
        function createFactoryWithValidation(type) {
          var validatedFactory = createElementWithValidation.bind(null, type);
          validatedFactory.type = type;
          {
            if (!didWarnAboutDeprecatedCreateFactory) {
              didWarnAboutDeprecatedCreateFactory = true;
              warn("React.createFactory() is deprecated and will be removed in a future major release. Consider using JSX or use React.createElement() directly instead.");
            }
            Object.defineProperty(validatedFactory, "type", {
              enumerable: false,
              get: function() {
                warn("Factory.type is deprecated. Access the class directly before passing it to createFactory.");
                Object.defineProperty(this, "type", {
                  value: type
                });
                return type;
              }
            });
          }
          return validatedFactory;
        }
        function cloneElementWithValidation(element, props, children) {
          var newElement = cloneElement.apply(this, arguments);
          for (var i = 2; i < arguments.length; i++) {
            validateChildKeys(arguments[i], newElement.type);
          }
          validatePropTypes(newElement);
          return newElement;
        }
        function startTransition(scope, options) {
          var prevTransition = ReactCurrentBatchConfig.transition;
          ReactCurrentBatchConfig.transition = {};
          var currentTransition = ReactCurrentBatchConfig.transition;
          {
            ReactCurrentBatchConfig.transition._updatedFibers = /* @__PURE__ */ new Set();
          }
          try {
            scope();
          } finally {
            ReactCurrentBatchConfig.transition = prevTransition;
            {
              if (prevTransition === null && currentTransition._updatedFibers) {
                var updatedFibersCount = currentTransition._updatedFibers.size;
                if (updatedFibersCount > 10) {
                  warn("Detected a large number of updates inside startTransition. If this is due to a subscription please re-write it to use React provided hooks. Otherwise concurrent mode guarantees are off the table.");
                }
                currentTransition._updatedFibers.clear();
              }
            }
          }
        }
        var didWarnAboutMessageChannel = false;
        var enqueueTaskImpl = null;
        function enqueueTask(task) {
          if (enqueueTaskImpl === null) {
            try {
              var requireString = ("require" + Math.random()).slice(0, 7);
              var nodeRequire = module2 && module2[requireString];
              enqueueTaskImpl = nodeRequire.call(module2, "timers").setImmediate;
            } catch (_err) {
              enqueueTaskImpl = function(callback) {
                {
                  if (didWarnAboutMessageChannel === false) {
                    didWarnAboutMessageChannel = true;
                    if (typeof MessageChannel === "undefined") {
                      error("This browser does not have a MessageChannel implementation, so enqueuing tasks via await act(async () => ...) will fail. Please file an issue at https://github.com/facebook/react/issues if you encounter this warning.");
                    }
                  }
                }
                var channel = new MessageChannel();
                channel.port1.onmessage = callback;
                channel.port2.postMessage(void 0);
              };
            }
          }
          return enqueueTaskImpl(task);
        }
        var actScopeDepth = 0;
        var didWarnNoAwaitAct = false;
        function act(callback) {
          {
            var prevActScopeDepth = actScopeDepth;
            actScopeDepth++;
            if (ReactCurrentActQueue.current === null) {
              ReactCurrentActQueue.current = [];
            }
            var prevIsBatchingLegacy = ReactCurrentActQueue.isBatchingLegacy;
            var result;
            try {
              ReactCurrentActQueue.isBatchingLegacy = true;
              result = callback();
              if (!prevIsBatchingLegacy && ReactCurrentActQueue.didScheduleLegacyUpdate) {
                var queue = ReactCurrentActQueue.current;
                if (queue !== null) {
                  ReactCurrentActQueue.didScheduleLegacyUpdate = false;
                  flushActQueue(queue);
                }
              }
            } catch (error2) {
              popActScope(prevActScopeDepth);
              throw error2;
            } finally {
              ReactCurrentActQueue.isBatchingLegacy = prevIsBatchingLegacy;
            }
            if (result !== null && typeof result === "object" && typeof result.then === "function") {
              var thenableResult = result;
              var wasAwaited = false;
              var thenable = {
                then: function(resolve, reject) {
                  wasAwaited = true;
                  thenableResult.then(function(returnValue2) {
                    popActScope(prevActScopeDepth);
                    if (actScopeDepth === 0) {
                      recursivelyFlushAsyncActWork(returnValue2, resolve, reject);
                    } else {
                      resolve(returnValue2);
                    }
                  }, function(error2) {
                    popActScope(prevActScopeDepth);
                    reject(error2);
                  });
                }
              };
              {
                if (!didWarnNoAwaitAct && typeof Promise !== "undefined") {
                  Promise.resolve().then(function() {
                  }).then(function() {
                    if (!wasAwaited) {
                      didWarnNoAwaitAct = true;
                      error("You called act(async () => ...) without await. This could lead to unexpected testing behaviour, interleaving multiple act calls and mixing their scopes. You should - await act(async () => ...);");
                    }
                  });
                }
              }
              return thenable;
            } else {
              var returnValue = result;
              popActScope(prevActScopeDepth);
              if (actScopeDepth === 0) {
                var _queue = ReactCurrentActQueue.current;
                if (_queue !== null) {
                  flushActQueue(_queue);
                  ReactCurrentActQueue.current = null;
                }
                var _thenable = {
                  then: function(resolve, reject) {
                    if (ReactCurrentActQueue.current === null) {
                      ReactCurrentActQueue.current = [];
                      recursivelyFlushAsyncActWork(returnValue, resolve, reject);
                    } else {
                      resolve(returnValue);
                    }
                  }
                };
                return _thenable;
              } else {
                var _thenable2 = {
                  then: function(resolve, reject) {
                    resolve(returnValue);
                  }
                };
                return _thenable2;
              }
            }
          }
        }
        function popActScope(prevActScopeDepth) {
          {
            if (prevActScopeDepth !== actScopeDepth - 1) {
              error("You seem to have overlapping act() calls, this is not supported. Be sure to await previous act() calls before making a new one. ");
            }
            actScopeDepth = prevActScopeDepth;
          }
        }
        function recursivelyFlushAsyncActWork(returnValue, resolve, reject) {
          {
            var queue = ReactCurrentActQueue.current;
            if (queue !== null) {
              try {
                flushActQueue(queue);
                enqueueTask(function() {
                  if (queue.length === 0) {
                    ReactCurrentActQueue.current = null;
                    resolve(returnValue);
                  } else {
                    recursivelyFlushAsyncActWork(returnValue, resolve, reject);
                  }
                });
              } catch (error2) {
                reject(error2);
              }
            } else {
              resolve(returnValue);
            }
          }
        }
        var isFlushing = false;
        function flushActQueue(queue) {
          {
            if (!isFlushing) {
              isFlushing = true;
              var i = 0;
              try {
                for (; i < queue.length; i++) {
                  var callback = queue[i];
                  do {
                    callback = callback(true);
                  } while (callback !== null);
                }
                queue.length = 0;
              } catch (error2) {
                queue = queue.slice(i + 1);
                throw error2;
              } finally {
                isFlushing = false;
              }
            }
          }
        }
        var createElement$1 = createElementWithValidation;
        var cloneElement$1 = cloneElementWithValidation;
        var createFactory = createFactoryWithValidation;
        var Children = {
          map: mapChildren,
          forEach: forEachChildren,
          count: countChildren,
          toArray,
          only: onlyChild
        };
        exports2.Children = Children;
        exports2.Component = Component;
        exports2.Fragment = REACT_FRAGMENT_TYPE;
        exports2.Profiler = REACT_PROFILER_TYPE;
        exports2.PureComponent = PureComponent;
        exports2.StrictMode = REACT_STRICT_MODE_TYPE;
        exports2.Suspense = REACT_SUSPENSE_TYPE;
        exports2.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = ReactSharedInternals;
        exports2.act = act;
        exports2.cloneElement = cloneElement$1;
        exports2.createContext = createContext;
        exports2.createElement = createElement$1;
        exports2.createFactory = createFactory;
        exports2.createRef = createRef;
        exports2.forwardRef = forwardRef;
        exports2.isValidElement = isValidElement;
        exports2.lazy = lazy;
        exports2.memo = memo;
        exports2.startTransition = startTransition;
        exports2.unstable_act = act;
        exports2.useCallback = useCallback;
        exports2.useContext = useContext;
        exports2.useDebugValue = useDebugValue2;
        exports2.useDeferredValue = useDeferredValue;
        exports2.useEffect = useEffect;
        exports2.useId = useId;
        exports2.useImperativeHandle = useImperativeHandle;
        exports2.useInsertionEffect = useInsertionEffect;
        exports2.useLayoutEffect = useLayoutEffect;
        exports2.useMemo = useMemo;
        exports2.useReducer = useReducer;
        exports2.useRef = useRef;
        exports2.useState = useState;
        exports2.useSyncExternalStore = useSyncExternalStore;
        exports2.useTransition = useTransition;
        exports2.version = ReactVersion;
        if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ !== "undefined" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop === "function") {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(new Error());
        }
      })();
    }
  }
});

// node_modules/react/index.js
var require_react = __commonJS({
  "node_modules/react/index.js"(exports2, module2) {
    "use strict";
    if (process.env.NODE_ENV === "production") {
      module2.exports = require_react_production_min();
    } else {
      module2.exports = require_react_development();
    }
  }
});

// node_modules/use-sync-external-store/cjs/use-sync-external-store-shim.production.js
var require_use_sync_external_store_shim_production = __commonJS({
  "node_modules/use-sync-external-store/cjs/use-sync-external-store-shim.production.js"(exports2) {
    "use strict";
    var React = require_react();
    function is(x, y) {
      return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
    }
    var objectIs = "function" === typeof Object.is ? Object.is : is;
    var useState = React.useState;
    var useEffect = React.useEffect;
    var useLayoutEffect = React.useLayoutEffect;
    var useDebugValue2 = React.useDebugValue;
    function useSyncExternalStore$2(subscribe, getSnapshot) {
      var value = getSnapshot(), _useState = useState({ inst: { value, getSnapshot } }), inst = _useState[0].inst, forceUpdate = _useState[1];
      useLayoutEffect(
        function() {
          inst.value = value;
          inst.getSnapshot = getSnapshot;
          checkIfSnapshotChanged(inst) && forceUpdate({ inst });
        },
        [subscribe, value, getSnapshot]
      );
      useEffect(
        function() {
          checkIfSnapshotChanged(inst) && forceUpdate({ inst });
          return subscribe(function() {
            checkIfSnapshotChanged(inst) && forceUpdate({ inst });
          });
        },
        [subscribe]
      );
      useDebugValue2(value);
      return value;
    }
    function checkIfSnapshotChanged(inst) {
      var latestGetSnapshot = inst.getSnapshot;
      inst = inst.value;
      try {
        var nextValue = latestGetSnapshot();
        return !objectIs(inst, nextValue);
      } catch (error) {
        return true;
      }
    }
    function useSyncExternalStore$1(subscribe, getSnapshot) {
      return getSnapshot();
    }
    var shim = "undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement ? useSyncExternalStore$1 : useSyncExternalStore$2;
    exports2.useSyncExternalStore = void 0 !== React.useSyncExternalStore ? React.useSyncExternalStore : shim;
  }
});

// node_modules/use-sync-external-store/cjs/use-sync-external-store-shim.development.js
var require_use_sync_external_store_shim_development = __commonJS({
  "node_modules/use-sync-external-store/cjs/use-sync-external-store-shim.development.js"(exports2) {
    "use strict";
    "production" !== process.env.NODE_ENV && function() {
      function is(x, y) {
        return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
      }
      function useSyncExternalStore$2(subscribe, getSnapshot) {
        didWarnOld18Alpha || void 0 === React.startTransition || (didWarnOld18Alpha = true, console.error(
          "You are using an outdated, pre-release alpha of React 18 that does not support useSyncExternalStore. The use-sync-external-store shim will not work correctly. Upgrade to a newer pre-release."
        ));
        var value = getSnapshot();
        if (!didWarnUncachedGetSnapshot) {
          var cachedValue = getSnapshot();
          objectIs(value, cachedValue) || (console.error(
            "The result of getSnapshot should be cached to avoid an infinite loop"
          ), didWarnUncachedGetSnapshot = true);
        }
        cachedValue = useState({
          inst: { value, getSnapshot }
        });
        var inst = cachedValue[0].inst, forceUpdate = cachedValue[1];
        useLayoutEffect(
          function() {
            inst.value = value;
            inst.getSnapshot = getSnapshot;
            checkIfSnapshotChanged(inst) && forceUpdate({ inst });
          },
          [subscribe, value, getSnapshot]
        );
        useEffect(
          function() {
            checkIfSnapshotChanged(inst) && forceUpdate({ inst });
            return subscribe(function() {
              checkIfSnapshotChanged(inst) && forceUpdate({ inst });
            });
          },
          [subscribe]
        );
        useDebugValue2(value);
        return value;
      }
      function checkIfSnapshotChanged(inst) {
        var latestGetSnapshot = inst.getSnapshot;
        inst = inst.value;
        try {
          var nextValue = latestGetSnapshot();
          return !objectIs(inst, nextValue);
        } catch (error) {
          return true;
        }
      }
      function useSyncExternalStore$1(subscribe, getSnapshot) {
        return getSnapshot();
      }
      "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
      var React = require_react(), objectIs = "function" === typeof Object.is ? Object.is : is, useState = React.useState, useEffect = React.useEffect, useLayoutEffect = React.useLayoutEffect, useDebugValue2 = React.useDebugValue, didWarnOld18Alpha = false, didWarnUncachedGetSnapshot = false, shim = "undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement ? useSyncExternalStore$1 : useSyncExternalStore$2;
      exports2.useSyncExternalStore = void 0 !== React.useSyncExternalStore ? React.useSyncExternalStore : shim;
      "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
    }();
  }
});

// node_modules/use-sync-external-store/shim/index.js
var require_shim = __commonJS({
  "node_modules/use-sync-external-store/shim/index.js"(exports2, module2) {
    "use strict";
    if (process.env.NODE_ENV === "production") {
      module2.exports = require_use_sync_external_store_shim_production();
    } else {
      module2.exports = require_use_sync_external_store_shim_development();
    }
  }
});

// node_modules/use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.production.js
var require_with_selector_production = __commonJS({
  "node_modules/use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.production.js"(exports2) {
    "use strict";
    var React = require_react();
    var shim = require_shim();
    function is(x, y) {
      return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
    }
    var objectIs = "function" === typeof Object.is ? Object.is : is;
    var useSyncExternalStore = shim.useSyncExternalStore;
    var useRef = React.useRef;
    var useEffect = React.useEffect;
    var useMemo = React.useMemo;
    var useDebugValue2 = React.useDebugValue;
    exports2.useSyncExternalStoreWithSelector = function(subscribe, getSnapshot, getServerSnapshot, selector, isEqual) {
      var instRef = useRef(null);
      if (null === instRef.current) {
        var inst = { hasValue: false, value: null };
        instRef.current = inst;
      } else inst = instRef.current;
      instRef = useMemo(
        function() {
          function memoizedSelector(nextSnapshot) {
            if (!hasMemo) {
              hasMemo = true;
              memoizedSnapshot = nextSnapshot;
              nextSnapshot = selector(nextSnapshot);
              if (void 0 !== isEqual && inst.hasValue) {
                var currentSelection = inst.value;
                if (isEqual(currentSelection, nextSnapshot))
                  return memoizedSelection = currentSelection;
              }
              return memoizedSelection = nextSnapshot;
            }
            currentSelection = memoizedSelection;
            if (objectIs(memoizedSnapshot, nextSnapshot)) return currentSelection;
            var nextSelection = selector(nextSnapshot);
            if (void 0 !== isEqual && isEqual(currentSelection, nextSelection))
              return memoizedSnapshot = nextSnapshot, currentSelection;
            memoizedSnapshot = nextSnapshot;
            return memoizedSelection = nextSelection;
          }
          var hasMemo = false, memoizedSnapshot, memoizedSelection, maybeGetServerSnapshot = void 0 === getServerSnapshot ? null : getServerSnapshot;
          return [
            function() {
              return memoizedSelector(getSnapshot());
            },
            null === maybeGetServerSnapshot ? void 0 : function() {
              return memoizedSelector(maybeGetServerSnapshot());
            }
          ];
        },
        [getSnapshot, getServerSnapshot, selector, isEqual]
      );
      var value = useSyncExternalStore(subscribe, instRef[0], instRef[1]);
      useEffect(
        function() {
          inst.hasValue = true;
          inst.value = value;
        },
        [value]
      );
      useDebugValue2(value);
      return value;
    };
  }
});

// node_modules/use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.development.js
var require_with_selector_development = __commonJS({
  "node_modules/use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.development.js"(exports2) {
    "use strict";
    "production" !== process.env.NODE_ENV && function() {
      function is(x, y) {
        return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
      }
      "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
      var React = require_react(), shim = require_shim(), objectIs = "function" === typeof Object.is ? Object.is : is, useSyncExternalStore = shim.useSyncExternalStore, useRef = React.useRef, useEffect = React.useEffect, useMemo = React.useMemo, useDebugValue2 = React.useDebugValue;
      exports2.useSyncExternalStoreWithSelector = function(subscribe, getSnapshot, getServerSnapshot, selector, isEqual) {
        var instRef = useRef(null);
        if (null === instRef.current) {
          var inst = { hasValue: false, value: null };
          instRef.current = inst;
        } else inst = instRef.current;
        instRef = useMemo(
          function() {
            function memoizedSelector(nextSnapshot) {
              if (!hasMemo) {
                hasMemo = true;
                memoizedSnapshot = nextSnapshot;
                nextSnapshot = selector(nextSnapshot);
                if (void 0 !== isEqual && inst.hasValue) {
                  var currentSelection = inst.value;
                  if (isEqual(currentSelection, nextSnapshot))
                    return memoizedSelection = currentSelection;
                }
                return memoizedSelection = nextSnapshot;
              }
              currentSelection = memoizedSelection;
              if (objectIs(memoizedSnapshot, nextSnapshot))
                return currentSelection;
              var nextSelection = selector(nextSnapshot);
              if (void 0 !== isEqual && isEqual(currentSelection, nextSelection))
                return memoizedSnapshot = nextSnapshot, currentSelection;
              memoizedSnapshot = nextSnapshot;
              return memoizedSelection = nextSelection;
            }
            var hasMemo = false, memoizedSnapshot, memoizedSelection, maybeGetServerSnapshot = void 0 === getServerSnapshot ? null : getServerSnapshot;
            return [
              function() {
                return memoizedSelector(getSnapshot());
              },
              null === maybeGetServerSnapshot ? void 0 : function() {
                return memoizedSelector(maybeGetServerSnapshot());
              }
            ];
          },
          [getSnapshot, getServerSnapshot, selector, isEqual]
        );
        var value = useSyncExternalStore(subscribe, instRef[0], instRef[1]);
        useEffect(
          function() {
            inst.hasValue = true;
            inst.value = value;
          },
          [value]
        );
        useDebugValue2(value);
        return value;
      };
      "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
    }();
  }
});

// node_modules/use-sync-external-store/shim/with-selector.js
var require_with_selector = __commonJS({
  "node_modules/use-sync-external-store/shim/with-selector.js"(exports2, module2) {
    "use strict";
    if (process.env.NODE_ENV === "production") {
      module2.exports = require_with_selector_production();
    } else {
      module2.exports = require_with_selector_development();
    }
  }
});

// node_modules/zustand/esm/vanilla.mjs
var import_meta = {};
var createStoreImpl = (createState) => {
  let state;
  const listeners = /* @__PURE__ */ new Set();
  const setState = (partial, replace) => {
    const nextState = typeof partial === "function" ? partial(state) : partial;
    if (!Object.is(nextState, state)) {
      const previousState = state;
      state = (replace != null ? replace : typeof nextState !== "object" || nextState === null) ? nextState : Object.assign({}, state, nextState);
      listeners.forEach((listener) => listener(state, previousState));
    }
  };
  const getState = () => state;
  const getInitialState = () => initialState;
  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const destroy = () => {
    if ((import_meta.env ? import_meta.env.MODE : void 0) !== "production") {
      console.warn(
        "[DEPRECATED] The `destroy` method will be unsupported in a future version. Instead use unsubscribe function returned by subscribe. Everything will be garbage-collected if store is garbage-collected."
      );
    }
    listeners.clear();
  };
  const api = { setState, getState, getInitialState, subscribe, destroy };
  const initialState = state = createState(setState, getState, api);
  return api;
};
var createStore = (createState) => createState ? createStoreImpl(createState) : createStoreImpl;

// node_modules/zustand/esm/index.mjs
var import_react = __toESM(require_react(), 1);
var import_with_selector = __toESM(require_with_selector(), 1);
var import_meta2 = {};
var { useDebugValue } = import_react.default;
var { useSyncExternalStoreWithSelector } = import_with_selector.default;
var didWarnAboutEqualityFn = false;
var identity = (arg) => arg;
function useStore(api, selector = identity, equalityFn) {
  if ((import_meta2.env ? import_meta2.env.MODE : void 0) !== "production" && equalityFn && !didWarnAboutEqualityFn) {
    console.warn(
      "[DEPRECATED] Use `createWithEqualityFn` instead of `create` or use `useStoreWithEqualityFn` instead of `useStore`. They can be imported from 'zustand/traditional'. https://github.com/pmndrs/zustand/discussions/1937"
    );
    didWarnAboutEqualityFn = true;
  }
  const slice = useSyncExternalStoreWithSelector(
    api.subscribe,
    api.getState,
    api.getServerState || api.getInitialState,
    selector,
    equalityFn
  );
  useDebugValue(slice);
  return slice;
}
var createImpl = (createState) => {
  if ((import_meta2.env ? import_meta2.env.MODE : void 0) !== "production" && typeof createState !== "function") {
    console.warn(
      "[DEPRECATED] Passing a vanilla store will be unsupported in a future version. Instead use `import { useStore } from 'zustand'`."
    );
  }
  const api = typeof createState === "function" ? createStore(createState) : createState;
  const useBoundStore = (selector, equalityFn) => useStore(api, selector, equalityFn);
  Object.assign(useBoundStore, api);
  return useBoundStore;
};
var create = (createState) => createState ? createImpl(createState) : createImpl;

// node_modules/zustand/esm/middleware.mjs
var import_meta3 = {};
function createJSONStorage(getStorage, options) {
  let storage;
  try {
    storage = getStorage();
  } catch (_e) {
    return;
  }
  const persistStorage = {
    getItem: (name) => {
      var _a;
      const parse = (str2) => {
        if (str2 === null) {
          return null;
        }
        return JSON.parse(str2, options == null ? void 0 : options.reviver);
      };
      const str = (_a = storage.getItem(name)) != null ? _a : null;
      if (str instanceof Promise) {
        return str.then(parse);
      }
      return parse(str);
    },
    setItem: (name, newValue) => storage.setItem(
      name,
      JSON.stringify(newValue, options == null ? void 0 : options.replacer)
    ),
    removeItem: (name) => storage.removeItem(name)
  };
  return persistStorage;
}
var toThenable = (fn) => (input) => {
  try {
    const result = fn(input);
    if (result instanceof Promise) {
      return result;
    }
    return {
      then(onFulfilled) {
        return toThenable(onFulfilled)(result);
      },
      catch(_onRejected) {
        return this;
      }
    };
  } catch (e) {
    return {
      then(_onFulfilled) {
        return this;
      },
      catch(onRejected) {
        return toThenable(onRejected)(e);
      }
    };
  }
};
var oldImpl = (config, baseOptions) => (set, get, api) => {
  let options = {
    getStorage: () => localStorage,
    serialize: JSON.stringify,
    deserialize: JSON.parse,
    partialize: (state) => state,
    version: 0,
    merge: (persistedState, currentState) => ({
      ...currentState,
      ...persistedState
    }),
    ...baseOptions
  };
  let hasHydrated = false;
  const hydrationListeners = /* @__PURE__ */ new Set();
  const finishHydrationListeners = /* @__PURE__ */ new Set();
  let storage;
  try {
    storage = options.getStorage();
  } catch (_e) {
  }
  if (!storage) {
    return config(
      (...args) => {
        console.warn(
          `[zustand persist middleware] Unable to update item '${options.name}', the given storage is currently unavailable.`
        );
        set(...args);
      },
      get,
      api
    );
  }
  const thenableSerialize = toThenable(options.serialize);
  const setItem = () => {
    const state = options.partialize({ ...get() });
    let errorInSync;
    const thenable = thenableSerialize({ state, version: options.version }).then(
      (serializedValue) => storage.setItem(options.name, serializedValue)
    ).catch((e) => {
      errorInSync = e;
    });
    if (errorInSync) {
      throw errorInSync;
    }
    return thenable;
  };
  const savedSetState = api.setState;
  api.setState = (state, replace) => {
    savedSetState(state, replace);
    void setItem();
  };
  const configResult = config(
    (...args) => {
      set(...args);
      void setItem();
    },
    get,
    api
  );
  let stateFromStorage;
  const hydrate = () => {
    var _a;
    if (!storage) return;
    hasHydrated = false;
    hydrationListeners.forEach((cb) => cb(get()));
    const postRehydrationCallback = ((_a = options.onRehydrateStorage) == null ? void 0 : _a.call(options, get())) || void 0;
    return toThenable(storage.getItem.bind(storage))(options.name).then((storageValue) => {
      if (storageValue) {
        return options.deserialize(storageValue);
      }
    }).then((deserializedStorageValue) => {
      if (deserializedStorageValue) {
        if (typeof deserializedStorageValue.version === "number" && deserializedStorageValue.version !== options.version) {
          if (options.migrate) {
            return options.migrate(
              deserializedStorageValue.state,
              deserializedStorageValue.version
            );
          }
          console.error(
            `State loaded from storage couldn't be migrated since no migrate function was provided`
          );
        } else {
          return deserializedStorageValue.state;
        }
      }
    }).then((migratedState) => {
      var _a2;
      stateFromStorage = options.merge(
        migratedState,
        (_a2 = get()) != null ? _a2 : configResult
      );
      set(stateFromStorage, true);
      return setItem();
    }).then(() => {
      postRehydrationCallback == null ? void 0 : postRehydrationCallback(stateFromStorage, void 0);
      hasHydrated = true;
      finishHydrationListeners.forEach((cb) => cb(stateFromStorage));
    }).catch((e) => {
      postRehydrationCallback == null ? void 0 : postRehydrationCallback(void 0, e);
    });
  };
  api.persist = {
    setOptions: (newOptions) => {
      options = {
        ...options,
        ...newOptions
      };
      if (newOptions.getStorage) {
        storage = newOptions.getStorage();
      }
    },
    clearStorage: () => {
      storage == null ? void 0 : storage.removeItem(options.name);
    },
    getOptions: () => options,
    rehydrate: () => hydrate(),
    hasHydrated: () => hasHydrated,
    onHydrate: (cb) => {
      hydrationListeners.add(cb);
      return () => {
        hydrationListeners.delete(cb);
      };
    },
    onFinishHydration: (cb) => {
      finishHydrationListeners.add(cb);
      return () => {
        finishHydrationListeners.delete(cb);
      };
    }
  };
  hydrate();
  return stateFromStorage || configResult;
};
var newImpl = (config, baseOptions) => (set, get, api) => {
  let options = {
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => state,
    version: 0,
    merge: (persistedState, currentState) => ({
      ...currentState,
      ...persistedState
    }),
    ...baseOptions
  };
  let hasHydrated = false;
  const hydrationListeners = /* @__PURE__ */ new Set();
  const finishHydrationListeners = /* @__PURE__ */ new Set();
  let storage = options.storage;
  if (!storage) {
    return config(
      (...args) => {
        console.warn(
          `[zustand persist middleware] Unable to update item '${options.name}', the given storage is currently unavailable.`
        );
        set(...args);
      },
      get,
      api
    );
  }
  const setItem = () => {
    const state = options.partialize({ ...get() });
    return storage.setItem(options.name, {
      state,
      version: options.version
    });
  };
  const savedSetState = api.setState;
  api.setState = (state, replace) => {
    savedSetState(state, replace);
    void setItem();
  };
  const configResult = config(
    (...args) => {
      set(...args);
      void setItem();
    },
    get,
    api
  );
  api.getInitialState = () => configResult;
  let stateFromStorage;
  const hydrate = () => {
    var _a, _b;
    if (!storage) return;
    hasHydrated = false;
    hydrationListeners.forEach((cb) => {
      var _a2;
      return cb((_a2 = get()) != null ? _a2 : configResult);
    });
    const postRehydrationCallback = ((_b = options.onRehydrateStorage) == null ? void 0 : _b.call(options, (_a = get()) != null ? _a : configResult)) || void 0;
    return toThenable(storage.getItem.bind(storage))(options.name).then((deserializedStorageValue) => {
      if (deserializedStorageValue) {
        if (typeof deserializedStorageValue.version === "number" && deserializedStorageValue.version !== options.version) {
          if (options.migrate) {
            return [
              true,
              options.migrate(
                deserializedStorageValue.state,
                deserializedStorageValue.version
              )
            ];
          }
          console.error(
            `State loaded from storage couldn't be migrated since no migrate function was provided`
          );
        } else {
          return [false, deserializedStorageValue.state];
        }
      }
      return [false, void 0];
    }).then((migrationResult) => {
      var _a2;
      const [migrated, migratedState] = migrationResult;
      stateFromStorage = options.merge(
        migratedState,
        (_a2 = get()) != null ? _a2 : configResult
      );
      set(stateFromStorage, true);
      if (migrated) {
        return setItem();
      }
    }).then(() => {
      postRehydrationCallback == null ? void 0 : postRehydrationCallback(stateFromStorage, void 0);
      stateFromStorage = get();
      hasHydrated = true;
      finishHydrationListeners.forEach((cb) => cb(stateFromStorage));
    }).catch((e) => {
      postRehydrationCallback == null ? void 0 : postRehydrationCallback(void 0, e);
    });
  };
  api.persist = {
    setOptions: (newOptions) => {
      options = {
        ...options,
        ...newOptions
      };
      if (newOptions.storage) {
        storage = newOptions.storage;
      }
    },
    clearStorage: () => {
      storage == null ? void 0 : storage.removeItem(options.name);
    },
    getOptions: () => options,
    rehydrate: () => hydrate(),
    hasHydrated: () => hasHydrated,
    onHydrate: (cb) => {
      hydrationListeners.add(cb);
      return () => {
        hydrationListeners.delete(cb);
      };
    },
    onFinishHydration: (cb) => {
      finishHydrationListeners.add(cb);
      return () => {
        finishHydrationListeners.delete(cb);
      };
    }
  };
  if (!options.skipHydration) {
    hydrate();
  }
  return stateFromStorage || configResult;
};
var persistImpl = (config, baseOptions) => {
  if ("getStorage" in baseOptions || "serialize" in baseOptions || "deserialize" in baseOptions) {
    if ((import_meta3.env ? import_meta3.env.MODE : void 0) !== "production") {
      console.warn(
        "[DEPRECATED] `getStorage`, `serialize` and `deserialize` options are deprecated. Use `storage` option instead."
      );
    }
    return oldImpl(config, baseOptions);
  }
  return newImpl(config, baseOptions);
};
var persist = persistImpl;

// src/data/styles.ts
var STYLE_THEMES = [
  {
    id: "business-classic",
    name: "\u5546\u52A1\u7ECF\u5178",
    desc: "\u85CF\u84DD\u4E3B\u8272 + \u91D1\u94DC\u70B9\u7F00\uFF0C\u6807\u9898\u5C45\u4E2D\u52A0\u7C97\u5E26\u91D1\u8272\u4E0B\u5212\u7EBF\uFF0C\u767D\u5E95\u7EC6\u8FB9\u6846\u5361\u7247\uFF0C\u7A33\u91CD\u53EF\u4FE1\u3002",
    scene: "\u884C\u4E1A\u6D1E\u5BDF / \u653F\u7B56\u89E3\u8BFB / \u804C\u4E1A\u53D1\u5C55",
    swatch: ["#1F3A5F", "#C9A063", "#F5F6F8", "#FFFFFF"],
    tokens: {
      "--lc-primary": "#1F3A5F",
      "--lc-primary-bright": "#1F3A5F",
      "--lc-accent": "#C9A063",
      "--lc-bg": "#F5F6F8",
      "--lc-text": "#1F2933",
      "--lc-muted": "#6B7280",
      "--lc-title-align": "center",
      "--lc-title-weight": "700",
      "--lc-title-size": "24px",
      "--lc-title-deco": "underline",
      "--lc-body-size": "16px",
      "--lc-line-height": "1.75",
      "--lc-para-indent": "0",
      "--lc-quote-bg": "#EDF0F5",
      "--lc-quote-border": "#1F3A5F",
      "--lc-quote-style": "left-bar",
      "--lc-quote-text": "#25303D",
      "--lc-radius": "12px",
      "--lc-card-bg": "#FFFFFF",
      "--lc-card-text": "#1F2933",
      "--lc-card-border": "#E6E8EC",
      "--lc-divider-style": "solid",
      "--lc-divider-color": "#DDE1E8",
      "--lc-font-title": '"Noto Serif SC", "Songti SC", "Source Han Serif SC", serif',
      "--lc-letter-spacing": "0.02em"
    }
  },
  {
    id: "tech-future",
    name: "\u79D1\u6280\u672A\u6765",
    desc: "\u9AD8\u9971\u548C\u84DD + \u9752\u8272\u70B9\u7F00\uFF0C\u6807\u9898\u5927\u5B57\u91CD\u3001\u5B57\u8DDD\u6536\u7D27\u3001\u6E10\u53D8\u4E0B\u5212\u7EBF\uFF0C\u6DF1\u7A7A\u7070\u5361\u7247\u5F3A\u8C03\u6570\u636E\u611F\u3002",
    scene: "\u91D1\u878D\u79D1\u6280 / AI / \u6570\u636E\u6D1E\u5BDF",
    swatch: ["#0B5FFF", "#00C2C7", "#121826", "#F7F9FC"],
    tokens: {
      "--lc-primary": "#0B5FFF",
      "--lc-primary-bright": "#00C2C7",
      "--lc-accent": "#00C2C7",
      "--lc-bg": "#F7F9FC",
      "--lc-text": "#16213A",
      "--lc-muted": "#6B7A99",
      "--lc-title-align": "left",
      "--lc-title-weight": "800",
      "--lc-title-size": "26px",
      "--lc-title-deco": "gradient",
      "--lc-body-size": "15px",
      "--lc-line-height": "1.7",
      "--lc-para-indent": "0",
      "--lc-quote-bg": "#121826",
      "--lc-quote-border": "#00C2C7",
      "--lc-quote-style": "dark-block",
      "--lc-quote-text": "#E6EDF7",
      "--lc-radius": "14px",
      "--lc-card-bg": "#121826",
      "--lc-card-text": "#DCE6F5",
      "--lc-card-border": "#1E2A44",
      "--lc-divider-style": "dashed",
      "--lc-divider-color": "#C9D3E6",
      "--lc-font-title": '"Inter", "HarmonyOS Sans SC", "PingFang SC", sans-serif',
      "--lc-letter-spacing": "-0.01em"
    }
  },
  {
    id: "academic-rigor",
    name: "\u5B66\u9662\u4E25\u8C28",
    desc: "\u58A8\u7EFF + \u7C73\u767D + \u7816\u7EA2\u70B9\u7F00\uFF0C\u6807\u9898\u5C45\u4E2D\u5E8F\u53F7\u5316\uFF0C\u6B63\u6587\u6BB5\u9996\u7F29\u8FDB 2em\uFF0C\u5F15\u7528\u7C73\u9EC4\u5E95\uFF0C\u53CC\u7EBF\u5206\u5272\u3002",
    scene: "\u8003\u8BC1\u5E72\u8D27 / \u77E5\u8BC6\u70B9\u68B3\u7406 / \u6CD5\u89C4\u89E3\u8BFB",
    swatch: ["#1B4D3E", "#B4472F", "#FBF8F1", "#E4DBC8"],
    tokens: {
      "--lc-primary": "#1B4D3E",
      "--lc-primary-bright": "#1B4D3E",
      "--lc-accent": "#B4472F",
      "--lc-bg": "#FBF8F1",
      "--lc-text": "#2B2B2B",
      "--lc-muted": "#7A7468",
      "--lc-title-align": "center",
      "--lc-title-weight": "700",
      "--lc-title-size": "23px",
      "--lc-title-deco": "numbered",
      "--lc-body-size": "16px",
      "--lc-line-height": "1.85",
      "--lc-para-indent": "2em",
      "--lc-quote-bg": "#F3EDE0",
      "--lc-quote-border": "#B4472F",
      "--lc-quote-style": "left-bar",
      "--lc-quote-text": "#3A3128",
      "--lc-radius": "6px",
      "--lc-card-bg": "#FFFDF8",
      "--lc-card-text": "#2B2B2B",
      "--lc-card-border": "#E4DBC8",
      "--lc-divider-style": "double",
      "--lc-divider-color": "#D8CCB3",
      "--lc-font-title": '"Songti SC", "Noto Serif SC", serif',
      "--lc-letter-spacing": "0.04em"
    }
  },
  {
    id: "elegant-reading",
    name: "\u6E05\u96C5\u9605\u8BFB",
    desc: "\u83AB\u5170\u8FEA\u7EFF\u4E0E\u96FE\u84DD\uFF0C\u6696\u767D\u5E95\uFF0C\u6807\u9898\u7EC6\u7EBF\u70B9\u7F00\uFF0C\u884C\u9AD8 1.9 \u5927\u91CF\u7559\u767D\uFF0C\u8BFB\u8D77\u6765\u6CA1\u6709\u538B\u529B\u3002",
    scene: "\u804C\u4E1A\u6210\u957F / \u8F6F\u6280\u80FD / \u5FC3\u6001\u4E0E\u65B9\u6CD5",
    swatch: ["#7C9C8D", "#8FA8BE", "#FCFBF7", "#F4F1EA"],
    tokens: {
      "--lc-primary": "#7C9C8D",
      "--lc-primary-bright": "#8FA8BE",
      "--lc-accent": "#8FA8BE",
      "--lc-bg": "#FCFBF7",
      "--lc-text": "#3C4440",
      "--lc-muted": "#8A9490",
      "--lc-title-align": "center",
      "--lc-title-weight": "600",
      "--lc-title-size": "22px",
      "--lc-title-deco": "thin-line",
      "--lc-body-size": "15px",
      "--lc-line-height": "1.9",
      "--lc-para-indent": "0",
      "--lc-quote-bg": "#F4F1EA",
      "--lc-quote-border": "#7C9C8D",
      "--lc-quote-style": "left-bar",
      "--lc-quote-text": "#4A544E",
      "--lc-radius": "14px",
      "--lc-card-bg": "#FFFFFF",
      "--lc-card-text": "#3C4440",
      "--lc-card-border": "#EAE6DC",
      "--lc-divider-style": "solid",
      "--lc-divider-color": "#E5E1D6",
      "--lc-font-title": '"Noto Serif SC", "Songti SC", serif',
      "--lc-letter-spacing": "0.06em"
    }
  },
  {
    id: "vibrant-youth",
    name: "\u6D3B\u529B\u9752\u5C11",
    desc: "\u660E\u4EAE\u6A59 + \u6D3B\u529B\u9EC4\uFF0C\u5927\u5B57\u53F7\u6807\u9898\u4E0E\u5706\u89D2\u8272\u5757\u6807\u7B7E\uFF0C\u865A\u7EBF\u5206\u5272\u3001\u5706\u89D2\u5F69\u8272\u5361\u7247\u3002\u6807\u9898\u6587\u5B57\u4F7F\u7528\u6DF1\u8272\u53D8\u4F53 #C2410C \u4FDD\u8BC1\u767D\u5E95\u5BF9\u6BD4\u5EA6\uFF0C\u6A59\u8272\u4EC5\u7528\u4E8E\u8272\u5757\u4E0E\u88C5\u9970\u3002",
    scene: "\u6821\u62DB / \u6C42\u804C / \u5E74\u8F7B\u8BFB\u8005",
    swatch: ["#FF6B35", "#FFC53D", "#C2410C", "#FFF7EC"],
    tokens: {
      "--lc-primary": "#C2410C",
      "--lc-primary-bright": "#FF6B35",
      "--lc-accent": "#FFC53D",
      "--lc-bg": "#FFFDF7",
      "--lc-text": "#2D2A26",
      "--lc-muted": "#8A7F70",
      "--lc-title-align": "left",
      "--lc-title-weight": "800",
      "--lc-title-size": "26px",
      "--lc-title-deco": "block-tag",
      "--lc-body-size": "15px",
      "--lc-line-height": "1.7",
      "--lc-para-indent": "0",
      "--lc-quote-bg": "#FFF4E5",
      "--lc-quote-border": "#FF6B35",
      "--lc-quote-style": "card",
      "--lc-quote-text": "#6B3A14",
      "--lc-radius": "16px",
      "--lc-card-bg": "#FFF7EC",
      "--lc-card-text": "#2D2A26",
      "--lc-card-border": "#FFE0B2",
      "--lc-divider-style": "dashed",
      "--lc-divider-color": "#FFCC8F",
      "--lc-font-title": '"PingFang SC", "Microsoft YaHei", sans-serif',
      "--lc-letter-spacing": "0.01em"
    }
  },
  {
    id: "minimal-luxury",
    name: "\u6781\u7B80\u9AD8\u7AEF",
    desc: "\u7EAF\u9ED1 + \u9999\u69DF\u91D1\uFF0C\u7559\u767D\u5145\u8DB3\uFF0C\u6807\u9898\u7EC6\u886C\u7EBF\u5927\u5B57\u8DDD\u5C45\u4E2D\uFF0C\u4EC5\u7EC6\u91D1\u7EBF\u5206\u5272\uFF0C\u5361\u7247\u53EA\u7528\u7EC6\u8FB9\u6846\u3002",
    scene: "\u5E74\u5EA6\u62A5\u544A / \u91CD\u78C5\u53D1\u5E03 / \u54C1\u724C\u7A3F",
    swatch: ["#111111", "#C8A96A", "#FFFFFF", "#FAF8F4"],
    tokens: {
      "--lc-primary": "#111111",
      "--lc-primary-bright": "#C8A96A",
      "--lc-accent": "#C8A96A",
      "--lc-bg": "#FFFFFF",
      "--lc-text": "#333333",
      "--lc-muted": "#8C8C8C",
      "--lc-title-align": "center",
      "--lc-title-weight": "500",
      "--lc-title-size": "26px",
      "--lc-title-deco": "none",
      "--lc-body-size": "15px",
      "--lc-line-height": "2",
      "--lc-para-indent": "0",
      "--lc-quote-bg": "#FAF8F4",
      "--lc-quote-border": "#C8A96A",
      "--lc-quote-style": "hairline",
      "--lc-quote-text": "#4A4A4A",
      "--lc-radius": "2px",
      "--lc-card-bg": "#FFFFFF",
      "--lc-card-text": "#333333",
      "--lc-card-border": "#E8E4DA",
      "--lc-divider-style": "hairline",
      "--lc-divider-color": "#C8A96A",
      "--lc-font-title": '"Songti SC", "Noto Serif SC", serif',
      "--lc-letter-spacing": "0.14em"
    }
  }
];
var DEFAULT_STYLE_ID = "business-classic";

// src/lib/id.ts
var counter = 0;
function uid(prefix = "id") {
  counter += 1;
  const random = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36).slice(-6);
  return `${prefix}_${stamp}${counter.toString(36)}${random}`;
}
function shareToken() {
  const random = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36).slice(-4);
  return `s${stamp}${random}`;
}

// src/lib/formatDate.ts
function pad(n) {
  return n < 10 ? `0${n}` : `${n}`;
}
function toDateStr(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function toDateTimeStr(d = /* @__PURE__ */ new Date()) {
  return `${toDateStr(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function today() {
  return toDateStr();
}
function now() {
  return toDateTimeStr();
}
function dayOffset(days, base = /* @__PURE__ */ new Date()) {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}
function dateTimeOffset(days, hours = 0) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() + days);
  d.setHours(d.getHours() + hours);
  return toDateTimeStr(d);
}
function parseTime(value) {
  if (!value) return 0;
  const normalized = value.replace(/-/g, "/").replace("T", " ");
  const t = new Date(normalized).getTime();
  return Number.isNaN(t) ? 0 : t;
}

// src/lib/wordlist.ts
function collectArticleText(article) {
  const parts = [article.title];
  article.blocks.forEach((b) => {
    if (b.text) parts.push(b.text);
    if (b.items && b.items.length) parts.push(b.items.join(" "));
    if (b.caption) parts.push(b.caption);
  });
  if (article.xhs) {
    parts.push(article.xhs.coverTitle);
    parts.push(article.xhs.tags.join(" "));
  }
  return parts.filter(Boolean).join("\n");
}
function buildContext(text, index, length, radius = 12) {
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + length + radius);
  const prefix = start > 0 ? "\u2026" : "";
  const suffix = end < text.length ? "\u2026" : "";
  return `${prefix}${text.slice(start, end).replace(/\s+/g, " ")}${suffix}`;
}
var MAX_HITS_PER_WORD = 3;
var IGNORED_CHARS = /[\s\u3000·•\-—_.,，。、:：;；!！?？"'“”‘’()（）[\]【】<>《》/\\|]/;
function normalizeText(input) {
  const chars = [];
  const map = [];
  for (let i = 0; i < input.length; i += 1) {
    const original = input[i];
    const normalized = original.normalize("NFKC").toLowerCase();
    for (const ch of normalized) {
      if (IGNORED_CHARS.test(ch)) continue;
      chars.push(ch);
      map.push(i);
    }
  }
  return { text: chars.join(""), map };
}
function normalizeWord(word) {
  return normalizeText(word).text;
}
function matchCompliance(text, words) {
  const hits = [];
  const { text: normalized, map } = normalizeText(text);
  words.forEach((w) => {
    const needle = normalizeWord(w.word);
    if (!needle) return;
    let from = 0;
    let count = 0;
    while (count < MAX_HITS_PER_WORD) {
      const idx = normalized.indexOf(needle, from);
      if (idx < 0) break;
      const origStart = map[idx] ?? 0;
      const origEndIndex = map[idx + needle.length - 1] ?? origStart;
      hits.push({
        word: w.word.trim(),
        group: w.group,
        level: w.level,
        context: buildContext(text, origStart, Math.max(1, origEndIndex - origStart + 1))
      });
      count += 1;
      from = idx + needle.length;
    }
  });
  hits.sort((a, b) => a.level === b.level ? 0 : a.level === "block" ? -1 : 1);
  return hits;
}
function runComplianceCheck(text, words) {
  const hits = matchCompliance(text, words);
  const hasBlock = hits.some((h) => h.level === "block");
  const level = hasBlock ? "block" : hits.length > 0 ? "warn" : "pass";
  return { level, hits, checkedAt: now() };
}
function checkArticleCompliance(article, words) {
  return runComplianceCheck(collectArticleText(article), words);
}
var PLATFORM_LIMITS = {
  wechat: { title: 64, body: 5e4, cards: 0, tags: 0 },
  xhs: { title: 20, body: 1e3, cards: 18, tags: 10 }
};

// src/lib/hash.ts
function hashContent(input) {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) + hash + input.charCodeAt(i) | 0;
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
function serializeBlocks(blocks) {
  return blocks.map((b) => {
    const parts = [
      b.type,
      b.text ?? "",
      (b.items ?? []).join(""),
      b.caption ?? "",
      b.imageUrl ?? ""
    ];
    return parts.join("");
  }).join("");
}
function serializeFacts(facts) {
  return facts.map((f) => [f.claim, f.sourceName, f.sourceUrl, f.status, f.anchor].join("")).join("");
}
function fingerprintArticle(article) {
  return hashContent(
    [
      article.title.trim(),
      article.platform,
      serializeBlocks(article.blocks),
      article.xhs ? `${article.xhs.coverTitle}|${article.xhs.tags.join(",")}` : "",
      serializeFacts(article.facts ?? []),
      article.aiLabel ? "ai:1" : "ai:0"
    ].join("")
  );
}

// src/data/seed.ts
var COMPLIANCE_WORDS = [
  // 说明：不使用单字「最」作为词条（会误伤「最近 / 最后 / 最初」等日常表达），
  // 改为多字极限词，单字级极限表述由编辑人工判断。
  { word: "\u6700\u5F3A", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "warn" },
  { word: "\u6700\u4F73", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "warn" },
  { word: "\u6700\u4F4E\u4EF7", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "warn" },
  { word: "\u6700\u4FBF\u5B9C", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "warn" },
  { word: "\u7B2C\u4E00", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "block" },
  { word: "\u9876\u7EA7", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "block" },
  { word: "100%", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "block" },
  { word: "\u7EDD\u5BF9", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "block" },
  { word: "\u552F\u4E00", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "block" },
  { word: "\u53F2\u4E0A\u6700", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "warn" },
  { word: "\u56FD\u5BB6\u7EA7", group: "\u5E7F\u544A\u6CD5\u6781\u9650\u8BCD", level: "warn" },
  { word: "\u4FDD\u672C\u4FDD\u606F", group: "\u91D1\u878D\u7981\u8BED", level: "block" },
  { word: "\u7A33\u8D5A\u4E0D\u8D54", group: "\u91D1\u878D\u7981\u8BED", level: "block" },
  { word: "\u96F6\u98CE\u9669", group: "\u91D1\u878D\u7981\u8BED", level: "block" },
  { word: "\u9AD8\u6536\u76CA", group: "\u91D1\u878D\u7981\u8BED", level: "block" },
  { word: "\u4FDD\u672C", group: "\u91D1\u878D\u7981\u8BED", level: "block" },
  { word: "\u65E0\u98CE\u9669", group: "\u91D1\u878D\u7981\u8BED", level: "warn" },
  { word: "\u52A0\u5FAE\u4FE1", group: "\u5BFC\u6D41\u8FDD\u89C4", level: "block" },
  { word: "\u79C1\u4FE1\u9886\u8D44\u6599", group: "\u5BFC\u6D41\u8FDD\u89C4", level: "block" },
  { word: "\u626B\u7801\u52A0\u7FA4", group: "\u5BFC\u6D41\u8FDD\u89C4", level: "block" },
  { word: "\u626B\u7801", group: "\u5BFC\u6D41\u8FDD\u89C4", level: "warn" },
  { word: "\u514D\u8D39\u9886\u53D6", group: "\u8F6C\u5316\u5F15\u5BFC", level: "block" },
  { word: "\u9650\u65F6\u514D\u8D39", group: "\u8F6C\u5316\u5F15\u5BFC", level: "warn" },
  { word: "\u70B9\u51FB\u9886\u53D6", group: "\u8F6C\u5316\u5F15\u5BFC", level: "warn" },
  { word: "\u5305\u8FC7", group: "\u865A\u5047\u4EBA\u8BBE", level: "block" },
  { word: "\u4FDD\u8FC7", group: "\u865A\u5047\u4EBA\u8BBE", level: "block" },
  { word: "\u5185\u90E8\u6E20\u9053", group: "\u865A\u5047\u4EBA\u8BBE", level: "block" },
  { word: "\u5B98\u65B9\u6307\u5B9A", group: "\u865A\u5047\u4EBA\u8BBE", level: "warn" },
  { word: "\u901F\u6210", group: "\u865A\u5047\u4EBA\u8BBE", level: "warn" }
];
var PLATFORM_RULES = [
  {
    key: "xhs.title.max",
    label: "\u7B14\u8BB0\u6807\u9898\u5B57\u6570\u4E0A\u9650",
    value: "20",
    unit: "\u5B57",
    platform: "xhs",
    source: "\u5C0F\u7EA2\u4E66\u521B\u4F5C\u670D\u52A1\u5E73\u53F0 \xB7 \u53D1\u5E03\u9875\u63D0\u793A",
    verifyStatus: "verified",
    note: "\u8D85\u51FA\u4F1A\u88AB\u622A\u65AD\uFF0C\u5EFA\u8BAE 16-20 \u5B57"
  },
  {
    key: "xhs.body.max",
    label: "\u7B14\u8BB0\u6B63\u6587\u5B57\u6570\u4E0A\u9650",
    value: "1000",
    unit: "\u5B57\u7B26",
    platform: "xhs",
    source: "\u5C0F\u7EA2\u4E66\u521B\u4F5C\u670D\u52A1\u5E73\u53F0 \xB7 \u53D1\u5E03\u9875\u63D0\u793A",
    verifyStatus: "verified",
    note: "\u542B\u6362\u884C\u4E0E\u8BDD\u9898"
  },
  {
    key: "xhs.cards.max",
    label: "\u56FE\u96C6\u56FE\u7247\u6570\u91CF\u4E0A\u9650",
    value: "18",
    unit: "\u5F20",
    platform: "xhs",
    source: "\u5C0F\u7EA2\u4E66\u521B\u4F5C\u670D\u52A1\u5E73\u53F0",
    verifyStatus: "pending",
    note: "\u4EE5\u53D1\u5E03\u9875\u5B9E\u65F6\u63D0\u793A\u4E3A\u51C6"
  },
  {
    key: "xhs.ratio",
    label: "\u63A8\u8350\u5C01\u9762\u6BD4\u4F8B",
    value: "3:4",
    unit: "",
    platform: "xhs",
    source: "\u5C0F\u7EA2\u4E66\u521B\u4F5C\u670D\u52A1\u5E73\u53F0 \xB7 \u5C01\u9762\u88C1\u526A",
    verifyStatus: "verified",
    note: "\u7AD6\u7248 3:4\uFF0C\u5361\u7247\u6309\u6B64\u5C3A\u5BF8\u6E32\u67D3"
  },
  {
    key: "xhs.tags.max",
    label: "\u8BDD\u9898\u6807\u7B7E\u6570\u91CF\u4E0A\u9650",
    value: "10",
    unit: "\u4E2A",
    platform: "xhs",
    source: "\u5C0F\u7EA2\u4E66\u8FD0\u8425\u7ECF\u9A8C\u503C",
    verifyStatus: "pending",
    note: "\u8FC7\u591A\u4F1A\u7A00\u91CA\u6743\u91CD\uFF0C\u5EFA\u8BAE 5-8 \u4E2A"
  },
  {
    key: "wechat.title.max",
    label: "\u56FE\u6587\u6807\u9898\u5B57\u6570\u4E0A\u9650",
    value: "64",
    unit: "\u5B57",
    platform: "wechat",
    source: "\u5FAE\u4FE1\u516C\u4F17\u5E73\u53F0 \xB7 \u56FE\u6587\u7F16\u8F91\u5668",
    verifyStatus: "verified",
    note: "\u8D85\u8FC7 64 \u5B57\u5728\u8F6C\u53D1\u5361\u7247\u663E\u793A\u4E0D\u5168"
  },
  {
    key: "wechat.body.max",
    label: "\u6B63\u6587\u957F\u5EA6\u4E0A\u9650",
    value: "50000",
    unit: "\u5B57",
    platform: "wechat",
    source: "\u5FAE\u4FE1\u516C\u4F17\u5E73\u53F0 \xB7 \u56FE\u6587\u7F16\u8F91\u5668",
    verifyStatus: "verified",
    note: "\u5B9E\u9645\u5EFA\u8BAE\u63A7\u5236\u5728 3000 \u5B57\u4EE5\u5185"
  },
  {
    key: "wechat.cover.ratio",
    label: "\u5C01\u9762\u56FE\u6BD4\u4F8B",
    value: "2.35:1",
    unit: "",
    platform: "wechat",
    source: "\u5FAE\u4FE1\u516C\u4F17\u5E73\u53F0 \xB7 \u5C01\u9762\u8BBE\u7F6E",
    verifyStatus: "verified",
    note: "\u9996\u56FE 2.35:1\uFF0C\u8F6C\u53D1\u7F29\u7565\u56FE 1:1"
  }
];
var TOPIC_TEMPLATES = [
  {
    title: "2026 \u5E74\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8003\u8BD5\u65E5\u5386\uFF1A\u62A5\u540D\u5230\u62FF\u8BC1\u7684 6 \u4E2A\u8282\u70B9",
    angle: "\u628A\u5168\u5E74\u8003\u8BD5\u8282\u70B9\u505A\u6210\u4E00\u5F20\u65F6\u95F4\u8868\uFF0C\u5E2E\u8BFB\u8005\u4E00\u6B21\u6027\u6392\u5B8C\u5907\u8003\u8BA1\u5212",
    category: "\u8003\u8BC1\u89C4\u5212",
    platformFit: ["wechat", "xhs"],
    baseScore: 93,
    reasons: [
      "\u641C\u7D22\u610F\u56FE\u5F3A\uFF1A\u6BCF\u5E74 3 \u6708 / 8 \u6708\u62A5\u540D\u671F\uFF0C\u8003\u8BC1\u5173\u952E\u8BCD\u641C\u7D22\u91CF\u62AC\u5347",
      "\u53EF\u7ED3\u6784\u5316\uFF1A\u65F6\u95F4\u8F74 + \u6E05\u5355\uFF0C\u516C\u4F17\u53F7\u957F\u6587\u4E0E\u5C0F\u7EA2\u4E66\u5361\u7247\u90FD\u80FD\u88C5\u4E0B",
      "\u8F6C\u5316\u8DEF\u5F84\u6E05\u6670\uFF1A\u6587\u672B\u81EA\u7136\u627F\u63A5\u5907\u8003\u8BA1\u5212\u8868\uFF0C\u4E0D\u6D89\u53CA\u5BFC\u6D41"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u8003\u8BC1\u65E5\u5386"
  },
  {
    title: "\u6821\u62DB\u8FDB\u94F6\u884C\u9996\u5E74\uFF1A\u5148\u8003\u54EA\u672C\u8BC1\uFF0C\u600E\u4E48\u6392\u671F",
    angle: "\u6309\u5C97\u4F4D\u6761\u7EBF\u7ED9\u6821\u56ED\u65B0\u5458\u5DE5\u6392\u5E8F\u8BC1\u4E66\u4F18\u5148\u7EA7\uFF0C\u9644\u8F6E\u5C97\u671F\u6392\u671F\u5EFA\u8BAE",
    category: "\u6821\u62DB\u6C42\u804C",
    platformFit: ["wechat", "xhs"],
    baseScore: 91,
    reasons: [
      "\u53D7\u4F17\u660E\u786E\uFF1A\u5927\u4E09\u3001\u5927\u56DB\u4E0E\u521A\u5165\u804C\u7684\u65B0\u5458\u5DE5\uFF0C\u51B3\u7B56\u7126\u8651\u96C6\u4E2D",
      "\u75DB\u70B9\u5177\u4F53\uFF1A\u65F6\u95F4\u788E\u3001\u4E0D\u77E5\u9053\u8BE5\u8003\u4EC0\u4E48\uFF0C\u5BB9\u6613\u88AB\u6536\u85CF\u8F6C\u53D1",
      "\u53EF\u6C89\u6DC0\u7CFB\u5217\uFF1A\u540E\u7EED\u53EF\u5EF6\u4F38\u6210\u300C\u9996\u5E74\u6210\u957F\u6E05\u5355\u300D\u7CFB\u5217"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u6821\u62DB"
  },
  {
    title: "\u67DC\u5458\u8F6C\u5C97\u5BA2\u6237\u7ECF\u7406\uFF1A\u8BC1\u4E66\u7EC4\u5408\u4E0E\u7B80\u5386\u5199\u6CD5",
    angle: "\u4ECE\u67DC\u9762\u5230\u8425\u9500\u5C97\u7684\u80FD\u529B\u8FC1\u79FB\uFF0C\u8BB2\u6E05\u8BC1\u4E66\u5982\u4F55\u4E0E\u4E1A\u7EE9\u6848\u4F8B\u7ED1\u5B9A",
    category: "\u804C\u4E1A\u53D1\u5C55",
    platformFit: ["wechat", "xhs"],
    baseScore: 86,
    reasons: [
      "\u8F6C\u5C97\u8BDD\u9898\u5728\u94F6\u884C\u5185\u90E8\u793E\u7FA4\u8BA8\u8BBA\u5EA6\u9AD8\uFF0C\u5BB9\u6613\u5F15\u53D1\u8BC4\u8BBA\u4E92\u52A8",
      "\u5E26\u6709\u65B9\u6CD5\u8BBA\uFF1A\u8BC1\u4E66 + \u6848\u4F8B\u7684\u53CC\u7EBF\u5199\u6CD5\uFF0C\u6709\u5B9E\u64CD\u4EF7\u503C",
      "\u9002\u914D\u5C0F\u7EA2\u4E66\uFF1A\u53EF\u62C6\u6210 5-6 \u5F20\u5361\u7247\u7684\u6E05\u5355\u4F53"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u804C\u4E1A\u53D1\u5C55"
  },
  {
    title: "\u57FA\u91D1\u4ECE\u4E1A vs \u8BC1\u5238\u4ECE\u4E1A\uFF1A\u94F6\u884C\u4EBA\u5148\u8003\u54EA\u672C\u66F4\u5408\u9002",
    angle: "\u5BF9\u6BD4\u4E24\u672C\u8BC1\u4E66\u7684\u5C97\u4F4D\u9002\u914D\u5EA6\u3001\u8003\u8BD5\u7ED3\u6784\u3001\u957F\u671F\u4EF7\u503C",
    category: "\u8003\u8BC1\u89C4\u5212",
    platformFit: ["wechat", "xhs"],
    baseScore: 90,
    reasons: [
      "\u7ECF\u5178\u5BF9\u6BD4\u9898\uFF0C\u957F\u671F\u6709\u6548\uFF0C\u53EF\u6301\u7EED\u83B7\u5F97\u641C\u7D22\u6D41\u91CF",
      "\u7ED3\u8BBA\u660E\u786E\uFF0C\u8BFB\u8005\u613F\u610F\u8F6C\u53D1\u7ED9\u540C\u5B66\u6BD4\u5BF9",
      "\u4E24\u5E73\u53F0\u9002\u914D\uFF1A\u957F\u6587\u8BB2\u900F\u903B\u8F91\uFF0C\u5361\u7247\u7ED9\u7ED3\u8BBA"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u8BC1\u4E66\u5BF9\u6BD4"
  },
  {
    title: "AFP \u4E0E CFP\uFF1A\u7406\u8D22\u5C97\u7684\u6295\u5165\u4EA7\u51FA\u600E\u4E48\u7B97",
    angle: "\u628A\u57F9\u8BAD\u8D39\u3001\u5907\u8003\u65F6\u95F4\u3001\u5C97\u4F4D\u56DE\u62A5\u653E\u5728\u4E00\u5F20\u8868\u91CC\u7B97\u6E05\u695A",
    category: "\u804C\u4E1A\u53D1\u5C55",
    platformFit: ["wechat"],
    baseScore: 84,
    reasons: [
      "\u51B3\u7B56\u6210\u672C\u9AD8\u7684\u8BDD\u9898\uFF0C\u8BFB\u8005\u9700\u8981\u7B97\u8D26\u5F0F\u5185\u5BB9",
      "\u9002\u5408\u505A\u8868\u683C\u4E0E\u6D41\u7A0B\u56FE\uFF0C\u516C\u4F17\u53F7\u9605\u8BFB\u4F53\u9A8C\u597D",
      "\u6CE8\u610F\u5408\u89C4\uFF1A\u53EA\u505A\u6210\u672C\u4E0E\u8DEF\u5F84\u8BF4\u660E\uFF0C\u4E0D\u505A\u6536\u76CA\u627F\u8BFA"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u8FDB\u9636\u8BC1\u4E66"
  },
  {
    title: "\u94F6\u884C\u4EBA\u7684\u6708\u5EA6\u5B66\u4E60\u8BA1\u5212\uFF1A\u6BCF\u5929 40 \u5206\u949F\u600E\u4E48\u6392",
    angle: "\u7ED9\u5728\u804C\u8003\u751F\u4E00\u5957\u53EF\u6267\u884C\u7684\u8F7B\u91CF\u5B66\u4E60\u5355\u5143",
    category: "\u5B66\u4E60\u65B9\u6CD5",
    platformFit: ["wechat", "xhs"],
    baseScore: 82,
    reasons: [
      "\u4F4E\u95E8\u69DB\u65B9\u6CD5\u8BBA\uFF0C\u6536\u85CF\u7387\u9AD8",
      "\u53EF\u590D\u7528\u7CFB\u5217\uFF1A\u6309\u6708\u4EFD\u505A\u300C\u8BA1\u5212\u6A21\u677F\u300D\u66F4\u65B0",
      "\u9002\u914D\u5408\u89C4\uFF1A\u4E0D\u6D89\u53CA\u4EFB\u4F55\u627F\u8BFA\u6027\u8868\u8FF0"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u5B66\u4E60\u65B9\u6CD5"
  },
  {
    title: "\u4ECE\u67DC\u9762\u5230\u603B\u884C\uFF1A3 \u5E74\u664B\u5347\u8DEF\u5F84\u4E0A\u7684 5 \u4E2A\u5173\u952E\u52A8\u4F5C",
    angle: "\u7528\u65F6\u95F4\u8F74\u62C6\u89E3\u664B\u5347\u8282\u70B9\uFF0C\u6BCF\u4E2A\u8282\u70B9\u7ED9\u4E00\u4E2A\u53EF\u9A8C\u8BC1\u7684\u52A8\u4F5C",
    category: "\u804C\u4E1A\u53D1\u5C55",
    platformFit: ["wechat", "xhs"],
    baseScore: 88,
    reasons: [
      "\u6210\u957F\u53D9\u4E8B\u5929\u7136\u6709\u60C5\u7EEA\u4EF7\u503C\uFF0C\u8BC4\u8BBA\u533A\u5BB9\u6613\u6C89\u6DC0\u771F\u5B9E\u7ECF\u9A8C",
      "\u7ED3\u6784\u6E05\u6670\uFF1A5 \u4E2A\u52A8\u4F5C\u53EF\u62C6 5 \u5F20\u5361\u7247",
      "\u53EF\u5EF6\u5C55\u4E3A\u7CFB\u5217\uFF1A\u4E0D\u540C\u6761\u7EBF\u7684\u664B\u5347\u8DEF\u5F84"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u664B\u5347\u8DEF\u5F84"
  },
  {
    title: "\u94F6\u884C\u6821\u62DB\u9762\u8BD5\u9AD8\u9891\u95EE\u9898\uFF1A\u4ECE\u81EA\u6211\u4ECB\u7ECD\u5230\u6307\u6807\u538B\u529B",
    angle: "\u7ED9\u7ED3\u6784\u5316\u56DE\u7B54\u6846\u67B6\uFF0C\u4E0D\u8BB2\u7A7A\u8BDD",
    category: "\u6821\u62DB\u6C42\u804C",
    platformFit: ["xhs", "wechat"],
    baseScore: 89,
    reasons: [
      "\u5B63\u8282\u6027\u521A\u9700\uFF1A\u79CB\u62DB 9-11 \u6708\u3001\u6625\u62DB 3-4 \u6708",
      "\u5929\u7136\u6E05\u5355\u4F53\uFF0C\u9002\u5408\u5C0F\u7EA2\u4E66\u56FE\u96C6",
      "\u53EF\u6C89\u6DC0\u9898\u5E93\uFF0C\u5F62\u6210\u957F\u671F\u66F4\u65B0\u7684\u680F\u76EE"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u9762\u8BD5"
  },
  {
    title: "\u53CD\u6D17\u94B1\u4E0E\u5408\u89C4\u5C97\uFF1A\u5185\u90E8\u8F6C\u5C97\u7684\u80FD\u529B\u4E0E\u8BC1\u4E66\u6E05\u5355",
    angle: "\u5408\u89C4\u6761\u7EBF\u7684\u51C6\u5165\u95E8\u69DB\u4E0E\u80FD\u529B\u5730\u56FE\uFF0C\u9002\u5408\u60F3\u8F6C\u4E2D\u540E\u53F0\u7684\u8BFB\u8005",
    category: "\u5C97\u4F4D\u8BA4\u77E5",
    platformFit: ["wechat"],
    baseScore: 80,
    reasons: [
      "\u7EC6\u5206\u9009\u9898\u7ADE\u4E89\u5C0F\uFF0C\u7CBE\u51C6\u4EBA\u7FA4\u9ECF\u6027\u9AD8",
      "\u9700\u8981\u8F83\u591A\u653F\u7B56\u5F15\u7528\uFF0C\u9002\u5408\u505A\u4E8B\u5B9E\u6838\u67E5\u793A\u8303",
      "\u53EF\u627F\u63A5\u540E\u7EED\u7684\u5408\u89C4\u4E13\u9898\u7CFB\u5217"
    ],
    source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u5C97\u4F4D\u8BA4\u77E5"
  }
];
var bk = (type, rest = {}) => ({ id: uid("bk"), type, ...rest });
var ft = (claim, sourceName, sourceUrl, status, anchor) => ({ id: uid("ft"), claim, sourceName, sourceUrl, status, anchor });
function buildTopics() {
  const t = today();
  return [
    {
      id: "tp_fund_vs_sec",
      title: "\u57FA\u91D1\u4ECE\u4E1A vs \u8BC1\u5238\u4ECE\u4E1A\uFF1A\u94F6\u884C\u4EBA\u5148\u8003\u54EA\u672C\u66F4\u5408\u9002",
      angle: "\u5BF9\u6BD4\u4E24\u672C\u8BC1\u4E66\u7684\u5C97\u4F4D\u9002\u914D\u5EA6\u3001\u8003\u8BD5\u7ED3\u6784\u4E0E\u957F\u671F\u4EF7\u503C\uFF0C\u7ED9\u51FA\u5206\u6761\u7EBF\u7684\u7ED3\u8BBA",
      score: 92,
      reasons: [
        "\u7ECF\u5178\u5BF9\u6BD4\u9898\uFF0C\u957F\u671F\u6709\u641C\u7D22\u9700\u6C42\uFF0C\u6BCF\u5B63\u5EA6\u90FD\u6709\u7A33\u5B9A\u6D41\u91CF",
        "\u7ED3\u8BBA\u660E\u786E\u53EF\u622A\u56FE\u8F6C\u53D1\uFF0C\u8BC4\u8BBA\u533A\u5BB9\u6613\u5F62\u6210\u8BA8\u8BBA",
        "\u4E24\u5E73\u53F0\u901A\u7528\uFF1A\u957F\u6587\u8BB2\u903B\u8F91\uFF0C\u5361\u7247\u7ED9\u7ED3\u8BBA"
      ],
      platformFit: ["wechat", "xhs"],
      status: "pending",
      date: t,
      source: "\u4ECA\u65E5\u63A8\u8350 \xB7 \u8BC1\u4E66\u5BF9\u6BD4",
      category: "\u8003\u8BC1\u89C4\u5212"
    },
    {
      id: "tp_campus_first_year",
      title: "\u6821\u62DB\u8FDB\u94F6\u884C\u9996\u5E74\uFF1A\u5148\u8003\u54EA\u672C\u8BC1\uFF0C\u600E\u4E48\u6392\u671F",
      angle: "\u6309\u6761\u7EBF\u62C6\u5206\u8BC1\u4E66\u4F18\u5148\u7EA7\uFF0C\u9644\u8F6E\u5C97\u671F\u300C\u788E\u7247\u65F6\u95F4\u300D\u6392\u671F\u8868",
      score: 88,
      reasons: [
        "\u53D7\u4F17\u7CBE\u51C6\uFF1A\u5927\u4E09\u5230\u5927\u56DB + \u5165\u804C\u534A\u5E74\u5185\u7684\u65B0\u5458\u5DE5",
        "\u75DB\u70B9\u660E\u786E\uFF1A\u65F6\u95F4\u788E\u3001\u4FE1\u606F\u6742\uFF0C\u6536\u85CF\u7387\u9AD8",
        "\u53EF\u5EF6\u4F38\u6210\u300C\u9996\u5E74\u6210\u957F\u6E05\u5355\u300D\u7CFB\u5217\u9009\u9898"
      ],
      platformFit: ["wechat", "xhs"],
      status: "pending",
      date: t,
      source: "\u4ECA\u65E5\u63A8\u8350 \xB7 \u6821\u62DB",
      category: "\u6821\u62DB\u6C42\u804C"
    },
    {
      id: "tp_teller_to_rm",
      title: "\u67DC\u5458\u8F6C\u5C97\u5BA2\u6237\u7ECF\u7406\uFF1A\u8BC1\u4E66\u7EC4\u5408\u4E0E\u7B80\u5386\u5199\u6CD5",
      angle: "\u628A\u8BC1\u4E66\u548C\u771F\u5B9E\u4E1A\u7EE9\u6848\u4F8B\u7ED1\u5728\u4E00\u8D77\u8BB2\uFF0C\u89E3\u51B3\u300C\u53EA\u6709\u8BC1\u6CA1\u6709\u6545\u4E8B\u300D\u7684\u95EE\u9898",
      score: 83,
      reasons: [
        "\u94F6\u884C\u5185\u90E8\u793E\u7FA4\u8BA8\u8BBA\u5EA6\u9AD8\uFF0C\u8F6C\u5C97\u8BDD\u9898\u81EA\u5E26\u4E92\u52A8",
        "\u65B9\u6CD5\u8BBA\u5C5E\u6027\u5F3A\uFF1A\u8BC1\u4E66 + \u6848\u4F8B\u53CC\u7EBF\u5199\u6CD5",
        "\u5929\u7136\u9002\u5408\u5C0F\u7EA2\u4E66\u6E05\u5355\u4F53\uFF0C\u53EF\u62C6 5-6 \u5F20\u5361\u7247"
      ],
      platformFit: ["xhs", "wechat"],
      status: "pending",
      date: t,
      source: "\u4ECA\u65E5\u63A8\u8350 \xB7 \u804C\u4E1A\u53D1\u5C55",
      category: "\u804C\u4E1A\u53D1\u5C55"
    },
    {
      id: "tp_monthly_plan",
      title: "\u94F6\u884C\u4EBA\u7684\u6708\u5EA6\u5B66\u4E60\u8BA1\u5212\uFF1A\u6BCF\u5929 40 \u5206\u949F\u600E\u4E48\u6392",
      angle: "\u7ED9\u5728\u804C\u8003\u751F\u4E00\u5957\u53EF\u6267\u884C\u7684\u8F7B\u91CF\u5B66\u4E60\u5355\u5143\u4E0E\u6708\u5EA6\u8282\u594F",
      score: 90,
      reasons: ["\u4F4E\u95E8\u69DB\u65B9\u6CD5\u8BBA\uFF0C\u6536\u85CF\u7387\u9AD8", "\u53EF\u6309\u6708\u590D\u7528\uFF0C\u5F62\u6210\u56FA\u5B9A\u680F\u76EE", "\u4E0D\u6D89\u53CA\u4EFB\u4F55\u627F\u8BFA\u6027\u8868\u8FF0\uFF0C\u5408\u89C4\u5B89\u5168"],
      platformFit: ["wechat", "xhs"],
      status: "adopted",
      date: dayOffset(-1),
      source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u5B66\u4E60\u65B9\u6CD5",
      category: "\u5B66\u4E60\u65B9\u6CD5"
    },
    {
      id: "tp_afp_cfp",
      title: "AFP \u4E0E CFP\uFF1A\u7406\u8D22\u5C97\u7684\u6295\u5165\u4EA7\u51FA\u600E\u4E48\u7B97",
      angle: "\u628A\u57F9\u8BAD\u8D39\u7528\u3001\u5907\u8003\u65F6\u95F4\u4E0E\u5C97\u4F4D\u56DE\u62A5\u653E\u5728\u4E00\u5F20\u8868\u91CC\u7B97\u6E05\u695A",
      score: 86,
      reasons: ["\u51B3\u7B56\u6210\u672C\u9AD8\uFF0C\u8BFB\u8005\u9700\u8981\u7B97\u8D26\u5F0F\u5185\u5BB9", "\u9002\u5408\u8868\u683C\u4E0E\u6D41\u7A0B\u56FE\uFF0C\u957F\u6587\u9605\u8BFB\u4F53\u9A8C\u597D"],
      platformFit: ["wechat"],
      status: "adopted",
      date: dayOffset(-2),
      source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u8FDB\u9636\u8BC1\u4E66",
      category: "\u804C\u4E1A\u53D1\u5C55"
    },
    {
      id: "tp_interview_intro",
      title: "\u94F6\u884C\u9762\u8BD5\u81EA\u6211\u4ECB\u7ECD\uFF1A3 \u5206\u949F\u6A21\u677F\u62C6\u89E3",
      angle: "\u628A\u81EA\u6211\u4ECB\u7ECD\u62C6\u6210\u56DB\u6BB5\u7ED3\u6784\uFF0C\u6BCF\u6BB5\u7ED9\u53EF\u66FF\u6362\u7684\u53E5\u5F0F",
      score: 74,
      reasons: ["\u7ADE\u4E89\u6FC0\u70C8\uFF0C\u540C\u7C7B\u5185\u5BB9\u504F\u591A", "\u9700\u8981\u5DEE\u5F02\u5316\u6837\u672C\u624D\u80FD\u8D77\u91CF"],
      platformFit: ["xhs"],
      status: "ignored",
      date: dayOffset(-2),
      source: "\u9009\u9898\u6A21\u677F\u6C60 \xB7 \u9762\u8BD5",
      category: "\u6821\u62DB\u6C42\u804C"
    }
  ];
}
function buildArticles() {
  const created = dateTimeOffset(-4);
  const updated = dateTimeOffset(-1);
  const a1Blocks = [
    bk("paragraph", {
      text: "\u5F88\u591A\u540C\u5B66\u95EE\uFF0C\u8FDB\u94F6\u884C\u5230\u5E95\u8BE5\u5148\u8003\u57FA\u91D1\u4ECE\u4E1A\u8FD8\u662F\u8BC1\u5238\u4ECE\u4E1A\u3002\u4E24\u4E2A\u8003\u8BD5\u7684\u62A5\u540D\u95E8\u69DB\u90FD\u4E0D\u9AD8\uFF0C\u4F46\u5728\u5C97\u4F4D\u9002\u914D\u5EA6\u4E0A\u5DEE\u522B\u4E0D\u5C0F [src:1]\u3002"
    }),
    bk("heading", { text: "\u4E24\u672C\u8BC1\u4E66\u5728\u94F6\u884C\u4F53\u7CFB\u91CC\u7684\u5206\u91CF\u4E0D\u540C" }),
    bk("list", {
      items: [
        "\u57FA\u91D1\u4ECE\u4E1A\uFF1A\u94F6\u884C\u7406\u8D22\u3001\u4EE3\u9500\u57FA\u91D1\u3001\u8D22\u5BCC\u7BA1\u7406\u6761\u7EBF\u7684\u5E38\u89C1\u51C6\u5165\u8981\u6C42 [src:1]",
        "\u8BC1\u5238\u4ECE\u4E1A\uFF1A\u6D89\u53CA\u8BC1\u5238\u7ECF\u7EAA\u3001\u6295\u987E\u7C7B\u4E1A\u52A1\u7684\u5C97\u4F4D\u66F4\u770B\u91CD [src:3]",
        "\u5171\u540C\u70B9\uFF1A\u8003\u8BD5\u4EE5\u5355\u9009\u9898\u4E3A\u4E3B\uFF0C\u5206\u79D1\u901A\u8FC7\uFF0C\u6210\u7EE9\u6709\u6548\u671F\u5404\u81EA\u72EC\u7ACB"
      ]
    }),
    bk("quote", { text: "\u8BC1\u4E66\u4E0D\u662F\u901A\u884C\u8BC1\u3002\u5B83\u7684\u4F5C\u7528\u662F\u5728\u540C\u7B49\u6761\u4EF6\u4E0B\uFF0C\u8BA9\u522B\u4EBA\u66F4\u5FEB\u76F8\u4FE1\u4F60\u61C2\u8FD9\u5757\u4E1A\u52A1\u3002" }),
    bk("callout", {
      text: "\u63D0\u793A\uFF1A\u62A5\u8003\u6761\u4EF6\u3001\u8003\u8BD5\u573A\u6B21\u4E0E\u5927\u7EB2\uFF0C\u8BF7\u4EE5\u4E2D\u56FD\u8BC1\u5238\u6295\u8D44\u57FA\u91D1\u4E1A\u534F\u4F1A\u3001\u4E2D\u56FD\u8BC1\u5238\u4E1A\u534F\u4F1A\u5F53\u5E74\u516C\u544A\u4E3A\u51C6\u3002"
    }),
    bk("divider"),
    bk("heading", { text: "\u4ECE\u5C97\u4F4D\u51FA\u53D1\u7684\u6392\u5E8F\u5EFA\u8BAE" }),
    bk("paragraph", {
      text: "\u5982\u679C\u4F60\u5DF2\u7ECF\u786E\u5B9A\u53BB\u7406\u8D22\u6761\u7EBF\uFF0C\u57FA\u91D1\u4ECE\u4E1A\u7684\u6295\u5165\u4EA7\u51FA\u66F4\u76F4\u63A5\uFF1B\u5982\u679C\u76EE\u6807\u662F\u5238\u5546\u6216\u5BF9\u6295\u987E\u65B9\u5411\u611F\u5174\u8DA3\uFF0C\u8BC1\u5238\u4ECE\u4E1A\u7684\u4E24\u79D1\u80FD\u5E2E\u4F60\u5148\u642D\u8D77\u4E1A\u52A1\u8BED\u8A00\u7684\u57FA\u7840\u3002"
    }),
    bk("paragraph", {
      text: "\u4E24\u7C7B\u8003\u8BD5\u7684\u5907\u8003\u5468\u671F\u53EF\u4EE5\u6309\u6708\u4F30\u7B97\uFF1A\u6309\u6BCF\u5929 40 \u5206\u949F\u8BA1\u7B97\uFF0C\u5355\u79D1\u901A\u5E38\u9700\u8981 4 \u5230 6 \u5468 [src:2]\u3002"
    }),
    bk(
      "image",
      { caption: "\u6761\u7EBF \xD7 \u8BC1\u4E66 \u7684\u4F18\u5148\u7EA7\u77E9\u9635\uFF08\u793A\u610F\u56FE\uFF0C\u5F85\u66FF\u6362\u4E3A\u81EA\u5236\u56FE\uFF09" }
    )
  ];
  const a1Facts = [
    ft(
      "\u94F6\u884C\u7406\u8D22\u3001\u4EE3\u9500\u6761\u7EBF\u666E\u904D\u5C06\u57FA\u91D1\u4ECE\u4E1A\u8D44\u683C\u4F5C\u4E3A\u5C97\u4F4D\u51C6\u5165\u8981\u6C42",
      "\u4E2D\u56FD\u8BC1\u5238\u6295\u8D44\u57FA\u91D1\u4E1A\u534F\u4F1A",
      "https://www.amac.org.cn/",
      "verified",
      "[src:1]"
    ),
    ft(
      "\u6309\u6BCF\u5929 40 \u5206\u949F\u8BA1\u7B97\uFF0C\u5355\u79D1\u5907\u8003\u901A\u5E38\u9700\u8981 4 \u5230 6 \u5468",
      "\u4E2D\u56FD\u94F6\u884C\u4E1A\u534F\u4F1A \xB7 \u5907\u8003\u6307\u5F15\uFF08\u5F85\u6838\u5BF9\u539F\u6587\uFF09",
      "https://www.china-cba.net/",
      "unverified",
      "[src:2]"
    ),
    ft(
      "\u8BC1\u5238\u4ECE\u4E1A\u8D44\u683C\u8003\u8BD5\u5206\u79D1\u901A\u8FC7\uFF0C\u5355\u79D1\u6210\u7EE9\u957F\u671F\u6709\u6548",
      "\u4E2D\u56FD\u8BC1\u5238\u4E1A\u534F\u4F1A",
      "https://www.sac.net.cn/",
      "verified",
      "[src:3]"
    )
  ];
  const a2Blocks = [
    bk("paragraph", {
      text: "\u6821\u62DB\u8FDB\u94F6\u884C\u4E4B\u540E\uFF0C\u57F9\u8BAD\u671F\u548C\u8F6E\u5C97\u671F\u4F1A\u628A\u65F6\u95F4\u5207\u5F97\u5F88\u788E\u3002\u8BC1\u4E66\u8981\u8003\uFF0C\u4F46\u4E0D\u80FD\u778E\u8003\uFF1A\u5148\u770B\u5C97\u4F4D\uFF0C\u518D\u6392\u65F6\u95F4\u3002"
    }),
    bk("heading", { text: "\u5148\u628A\u65F6\u95F4\u7EBF\u644A\u5F00" }),
    bk("list", {
      items: [
        "\u524D 2 \u4E2A\u6708\uFF1A\u9002\u5E94\u8F6E\u5C97\u8282\u594F\uFF0C\u53EA\u505A\u4FE1\u606F\u6536\u96C6\u4E0E\u89C4\u5212\uFF0C\u4E0D\u76F2\u76EE\u62A5\u540D",
        "\u7B2C 3 \u5230 6 \u4E2A\u6708\uFF1A\u62FF\u4E0B\u4E0E\u6240\u5728\u6761\u7EBF\u76F4\u63A5\u76F8\u5173\u7684\u5165\u95E8\u8BC1\u4E66",
        "\u534A\u5E74\u4E4B\u540E\uFF1A\u6309\u5B9A\u5C97\u7ED3\u679C\uFF0C\u518D\u8003\u8651\u8FDB\u9636\u8BC1\u4E66\u4E0E\u57F9\u8BAD\u9879\u76EE [src:3]"
      ]
    }),
    bk("quote", { text: "\u6392\u671F\u4E0D\u662F\u628A\u65E5\u7A0B\u586B\u6EE1\uFF0C\u800C\u662F\u8BA9\u6BCF\u4E2A\u9636\u6BB5\u53EA\u505A\u4E00\u4EF6\u786E\u5B9A\u7684\u4E8B\u3002" }),
    bk("heading", { text: "\u4E09\u6863\u4F18\u5148\u7EA7\u600E\u4E48\u6392" }),
    bk("paragraph", {
      text: "\u6309\u91CD\u8981\u7A0B\u5EA6\u6392\u4E0B\u6765\u662F\u8FD9\u6837\uFF1A\u5C97\u4F4D\u51C6\u5165\u7C7B\u4F18\u5148\uFF0C\u4E1A\u52A1\u62D3\u5C55\u7C7B\u5176\u6B21\uFF0C\u52A0\u5206\u9879\u7C7B\u653E\u5728\u8FD8\u6709\u4F59\u529B\u7684\u65F6\u5019\u3002\u51C6\u5165\u7C7B\u8BC1\u4E66\u76F4\u63A5\u5173\u7CFB\u5230\u4F60\u80FD\u4E0D\u80FD\u4E0A\u624B\u505A\u4E1A\u52A1\uFF0C\u4E1A\u52A1\u62D3\u5C55\u7C7B\u51B3\u5B9A\u4F60\u505A\u5F97\u987A\u4E0D\u987A\uFF0C\u52A0\u5206\u9879\u7C7B\u53EA\u5728\u7ADE\u8058\u4E0E\u8F6C\u5C97\u65F6\u8D77\u4F5C\u7528 [src:1]\u3002"
    }),
    bk("callout", {
      text: "\u4E0D\u8981\u4E00\u6B21\u62A5\u4E09\u79D1\u3002\u8F6E\u5C97\u671F\u4E34\u65F6\u5B89\u6392\u591A\uFF0C\u62A5\u540D\u524D\u5148\u548C\u5E26\u6559\u8001\u5E08\u786E\u8BA4\u63A5\u4E0B\u6765\u7684\u6392\u73ED\u3002"
    }),
    bk("divider"),
    bk("paragraph", {
      text: "\u5982\u679C\u4F60\u5DF2\u7ECF\u88AB\u5206\u5230\u7406\u8D22\u6761\u7EBF\uFF0C\u57FA\u91D1\u4ECE\u4E1A\u57FA\u672C\u7ED5\u4E0D\u5F00\uFF1B\u5982\u679C\u53BB\u5BF9\u516C\u6761\u7EBF\uFF0C\u94F6\u884C\u4E1A\u4E13\u4E1A\u4EBA\u5458\u804C\u4E1A\u8D44\u683C\uFF08\u521D\u7EA7\uFF09\u91CC\u7684\u6CD5\u5F8B\u6CD5\u89C4\u4E0E\u7EFC\u5408\u80FD\u529B\u79D1\u76EE\u66F4\u5B9E\u7528 [src:1]\u3002"
    }),
    bk("image", { caption: "\u8F6E\u5C97\u671F\u5907\u8003\u8282\u594F\uFF1A\u5148\u6478\u6E05\u6392\u73ED\uFF0C\u518D\u5B9A\u8003\u8BD5\u79D1\u76EE" }),
    bk("heading", { text: "\u51E0\u70B9\u63D0\u9192" }),
    bk("paragraph", {
      text: "\u8003\u8BD5\u5927\u7EB2\u4E0E\u573A\u6B21\u5B89\u6392\u6BCF\u5E74\u4F1A\u6709\u5FAE\u8C03\uFF0C\u62A5\u540D\u524D\u8BF7\u5230\u5B98\u65B9\u6E20\u9053\u6838\u5BF9\u5F53\u5E74\u516C\u544A [src:2]\u3002\u5177\u4F53\u5230\u67D0\u4E2A\u5206\u884C\u662F\u5426\u6709\u5185\u90E8\u6FC0\u52B1\u653F\u7B56\uFF0C\u4EE5\u6240\u5728\u5355\u4F4D\u4EBA\u529B\u90E8\u95E8\u7684\u8BF4\u660E\u4E3A\u51C6\u3002"
    })
  ];
  const a2Facts = [
    ft(
      "\u94F6\u884C\u4E1A\u4E13\u4E1A\u4EBA\u5458\u804C\u4E1A\u8D44\u683C\u8003\u8BD5\uFF08\u521D\u7EA7\uFF09\u8BBE\u300A\u94F6\u884C\u4E1A\u6CD5\u5F8B\u6CD5\u89C4\u4E0E\u7EFC\u5408\u80FD\u529B\u300B\u7B49\u79D1\u76EE",
      "\u4E2D\u56FD\u94F6\u884C\u4E1A\u534F\u4F1A",
      "https://www.china-cba.net/",
      "verified",
      "[src:1]"
    ),
    ft(
      "\u8003\u8BD5\u5927\u7EB2\u4E0E\u573A\u6B21\u5B89\u6392\u6BCF\u5E74\u8C03\u6574\uFF0C\u4EE5\u5B98\u65B9\u5F53\u5E74\u516C\u544A\u4E3A\u51C6",
      "\u4E2D\u56FD\u94F6\u884C\u4E1A\u534F\u4F1A",
      "https://www.china-cba.net/",
      "verified",
      "[src:2]"
    ),
    ft(
      "\u94F6\u884C\u6821\u62DB\u65B0\u5458\u5DE5\u901A\u5E38\u6709 3 \u5230 6 \u4E2A\u6708\u7684\u8F6E\u5C97\u4E0E\u57F9\u8BAD\u671F",
      "\u884C\u4E1A\u516C\u5F00\u62DB\u8058\u7B80\u7AE0\u6C47\u603B",
      "https://www.china-cba.net/",
      "verified",
      "[src:3]"
    )
  ];
  const a3Blocks = [
    bk("paragraph", { text: "\u4ECE\u67DC\u9762\u8F6C\u5BA2\u6237\u7ECF\u7406\uFF0C\u8003\u6838\u7684\u4E1C\u897F\u5168\u53D8\u4E86\uFF1A\u4E0D\u53EA\u662F\u4F1A\u4E0D\u4F1A\u529E\u4E1A\u52A1\uFF0C\u800C\u662F\u80FD\u4E0D\u80FD\u5E26\u6765\u5BA2\u6237\u3002" }),
    bk("heading", { text: "\u4F18\u5148\u8865\u7684\u4E09\u5F20\u8BC1" }),
    bk("list", {
      items: [
        "\u57FA\u91D1\u4ECE\u4E1A\uFF1A\u4EE3\u9500\u7C7B\u4E1A\u52A1\u7684\u57FA\u7840\u95E8\u69DB [src:1]",
        "\u94F6\u884C\u4E1A\u4E13\u4E1A\u4EBA\u5458\u804C\u4E1A\u8D44\u683C\uFF08\u521D\u7EA7\uFF09\uFF1A\u4FE1\u8D37\u4E0E\u5408\u89C4\u7684\u901A\u7528\u8BED\u8A00",
        "AFP\uFF1A\u7406\u8D22\u6761\u7EBF\u8FDB\u9636\u7684\u52A0\u5206\u9879\uFF0C\u9700\u5148\u5B8C\u6210\u6388\u6743\u57F9\u8BAD [src:2]"
      ]
    }),
    bk("quote", { text: "\u8F6C\u5C97\u9762\u8BD5\u91CC\uFF0C\u8BC1\u4E66\u53EA\u5360\u4E00\u53E5\u8BDD\uFF0C\u5269\u4E0B\u7684\u9760\u6848\u4F8B\u3002" }),
    bk("paragraph", {
      text: "\u5EFA\u8BAE\u628A\u8BC1\u4E66\u548C\u4E00\u4EF6\u771F\u5B9E\u7684\u5C0F\u4E8B\u7ED1\u5728\u4E00\u8D77\u8BB2\uFF1A\u4F60\u5E2E\u8C01\u89E3\u51B3\u8FC7\u4EC0\u4E48\u95EE\u9898\uFF0C\u7ED3\u679C\u5982\u4F55\u3002"
    })
  ];
  const a3Facts = [
    ft("\u57FA\u91D1\u4ECE\u4E1A\u8D44\u683C\u662F\u94F6\u884C\u4EE3\u9500\u7C7B\u4E1A\u52A1\u7684\u57FA\u7840\u95E8\u69DB", "\u4E2D\u56FD\u8BC1\u5238\u6295\u8D44\u57FA\u91D1\u4E1A\u534F\u4F1A", "https://www.amac.org.cn/", "verified", "[src:1]"),
    ft("AFP \u9700\u5148\u5B8C\u6210\u6388\u6743\u57F9\u8BAD\u5E76\u901A\u8FC7\u8003\u8BD5", "\u4E2D\u56FD\u91D1\u878D\u7406\u8D22\u6807\u51C6\u59D4\u5458\u4F1A", "https://www.cfps.org.cn/", "verified", "[src:2]")
  ];
  const a4Blocks = [
    bk("paragraph", {
      text: "\u5DE5\u4F5C\u65E5\u80FD\u6324\u51FA\u6765\u7684\u6574\u5757\u65F6\u95F4\uFF0C\u5F80\u5F80\u53EA\u6709\u665A\u4E0A\u90A3 40 \u5206\u949F\u3002\u628A\u5B83\u56FA\u5B9A\u4E0B\u6765\uFF0C\u6BD4\u5468\u672B\u7A81\u51FB\u66F4\u6709\u6548\u3002"
    }),
    bk("heading", { text: "\u4E00\u4E2A\u6708\u7684\u8282\u594F" }),
    bk("list", {
      items: [
        "\u7B2C 1 \u5468\uFF1A\u8FC7\u4E00\u904D\u8003\u7EB2\uFF0C\u6807\u51FA\u4E0D\u719F\u6089\u7684\u4E09\u7AE0",
        "\u7B2C 2 \u5230 3 \u5468\uFF1A\u6309\u7AE0\u5237\u9898\uFF0C\u9519\u9898\u5F53\u5929\u56DE\u770B",
        "\u7B2C 4 \u5468\uFF1A\u6574\u5377\u6A21\u62DF\u53EA\u505A\u4E24\u5957\uFF0C\u628A\u9519\u56E0\u5199\u4E0B\u6765"
      ]
    }),
    bk("paragraph", { text: "\u8FD9\u5957\u8282\u594F\u6765\u81EA\u5728\u804C\u8003\u751F\u7684\u7ECF\u9A8C\u5206\u4EAB\uFF0C\u5177\u4F53\u8FDB\u5EA6\u8981\u6309\u4F60\u7684\u57FA\u7840\u8C03\u6574 [src:1]\u3002" }),
    bk("quote", { text: "\u8BA1\u5212\u7684\u4EF7\u503C\u4E0D\u5728\u5B8C\u7F8E\uFF0C\u800C\u5728\u660E\u5929\u8FD8\u80FD\u7EE7\u7EED\u3002" }),
    bk("callout", { text: "\u5982\u679C\u8FD9\u5468\u52A0\u73ED\u8D85\u8FC7\u4E09\u5929\uFF0C\u628A\u5F53\u5468\u4EFB\u52A1\u51CF\u534A\uFF0C\u4E0D\u8981\u6574\u5468\u653E\u5F03\u3002" }),
    bk("divider"),
    bk("paragraph", { text: "\u62A5\u540D\u4E0E\u8003\u8BD5\u5B89\u6392\u8BF7\u4EE5\u5B98\u65B9\u516C\u544A\u4E3A\u51C6 [src:2]\u3002" })
  ];
  const a4Facts = [
    ft("\u5728\u804C\u8003\u751F\u666E\u904D\u91C7\u7528\u300C\u5DE5\u4F5C\u65E5 40 \u5206\u949F + \u5468\u672B\u6574\u5377\u300D\u7684\u5907\u8003\u8282\u594F", "\u884C\u4E1A\u516C\u5F00\u7ECF\u9A8C\u5206\u4EAB\u6C47\u603B", "https://www.china-cba.net/", "verified", "[src:1]"),
    ft("\u62A5\u540D\u4E0E\u8003\u8BD5\u5B89\u6392\u4EE5\u5B98\u65B9\u516C\u544A\u4E3A\u51C6", "\u4E2D\u56FD\u94F6\u884C\u4E1A\u534F\u4F1A", "https://www.china-cba.net/", "verified", "[src:2]")
  ];
  const a5Blocks = [
    bk("paragraph", {
      text: "AFP \u4E0E CFP \u662F\u7406\u8D22\u6761\u7EBF\u5E38\u88AB\u63D0\u5230\u7684\u4E24\u5F20\u8BC1\u4E66\u3002\u8981\u4E0D\u8981\u8003\uFF0C\u5148\u7B97\u6E05\u695A\u4E09\u7B14\u8D26\uFF1A\u94B1\u3001\u65F6\u95F4\u3001\u5C97\u4F4D\u56DE\u62A5\u3002"
    }),
    bk("heading", { text: "\u4E09\u7B14\u8D26\u600E\u4E48\u7B97" }),
    bk("list", {
      items: [
        "\u94B1\u7684\u8D26\uFF1A\u6388\u6743\u57F9\u8BAD\u4E0E\u8003\u8BD5\u8D39\u7528\u5C5E\u4E8E\u4E00\u6B21\u6027\u6295\u5165",
        "\u65F6\u95F4\u7684\u8D26\uFF1A\u5728\u804C\u5907\u8003\u901A\u5E38\u8981\u5360\u7528 2 \u5230 4 \u4E2A\u6708\u7684\u4E1A\u4F59\u65F6\u95F4",
        "\u56DE\u62A5\u7684\u8D26\uFF1A\u66F4\u591A\u4F53\u73B0\u5728\u7ADE\u8058\u8D44\u683C\u4E0E\u5BA2\u6237\u4FE1\u4EFB\u5EA6\u4E0A\uFF0C\u4E0D\u662F\u5373\u65F6\u56DE\u62A5 [src:1]"
      ]
    }),
    bk("quote", { text: "\u628A\u8BC1\u4E66\u5F53\u6210\u80FD\u529B\u8BC1\u660E\uFF0C\u800C\u4E0D\u662F\u6536\u5165\u627F\u8BFA\u3002" }),
    bk("paragraph", { text: "\u62A5\u540D\u6761\u4EF6\u4E0E\u57F9\u8BAD\u5B89\u6392\uFF0C\u4EE5\u4E2D\u56FD\u91D1\u878D\u7406\u8D22\u6807\u51C6\u59D4\u5458\u4F1A\u7684\u5B98\u65B9\u8BF4\u660E\u4E3A\u51C6\u3002" })
  ];
  const a5Facts = [
    ft("AFP / CFP \u7684\u57F9\u8BAD\u4E0E\u8003\u8BD5\u7531\u4E2D\u56FD\u91D1\u878D\u7406\u8D22\u6807\u51C6\u59D4\u5458\u4F1A\u7EC4\u7EC7", "\u4E2D\u56FD\u91D1\u878D\u7406\u8D22\u6807\u51C6\u59D4\u5458\u4F1A", "https://www.cfps.org.cn/", "verified", "[src:1]")
  ];
  const a6Blocks = [
    bk("paragraph", {
      text: "\u4ECE\u67DC\u9762\u5230\u603B\u884C\uFF0C\u4E09\u5E74\u65F6\u95F4\u591F\u4E0D\u591F\uFF1F\u591F\uFF0C\u4F46\u524D\u63D0\u662F\u4F60\u5728\u6BCF\u4E2A\u8282\u70B9\u90FD\u62FF\u5230\u4E86\u80FD\u8BC1\u660E\u81EA\u5DF1\u7684\u4E1C\u897F\u3002"
    }),
    bk("heading", { text: "\u8FD9\u4E00\u5E74\u8BE5\u505A\u7684\u52A8\u4F5C" }),
    bk("list", {
      items: [
        "\u5148\u628A\u624B\u4E0A\u7684\u4E1A\u52A1\u505A\u5230\u4E0D\u51FA\u9519\uFF0C\u518D\u8C08\u6A2A\u5411\u53D1\u5C55",
        "\u4E3B\u52A8\u63A5\u4E00\u4EF6\u6CA1\u4EBA\u613F\u610F\u63A5\u7684\u6D3B\uFF0C\u628A\u5B83\u505A\u6210\u53EF\u91CF\u5316\u7684\u7ED3\u679C",
        "\u628A\u7ED3\u679C\u5199\u6210\u4E00\u9875\u7EB8\u7684\u590D\u76D8\uFF0C\u53D1\u7ED9\u4F60\u7684\u76F4\u5C5E\u4E0A\u7EA7"
      ]
    }),
    bk("quote", { text: "\u664B\u5347\u8FD9\u4EF6\u4E8B\uFF0C\u8BC4\u5BA1\u770B\u7684\u4ECE\u6765\u4E0D\u662F\u82E6\u52B3\uFF0C\u800C\u662F\u53EF\u88AB\u9A8C\u8BC1\u7684\u7ED3\u679C\u3002" }),
    bk("divider"),
    bk("paragraph", { text: "\u5185\u90E8\u7ADE\u8058\u7684\u8D44\u683C\u6761\u4EF6\u7531\u5404\u5355\u4F4D\u4EBA\u529B\u90E8\u95E8\u53D1\u5E03\uFF0C\u672C\u6587\u53EA\u505A\u901A\u7528\u8DEF\u5F84\u53C2\u8003 [src:1]\u3002" })
  ];
  const a6Facts = [
    ft("\u94F6\u884C\u5185\u90E8\u7ADE\u8058\u7684\u8D44\u683C\u6761\u4EF6\u7531\u5404\u5355\u4F4D\u4EBA\u529B\u90E8\u95E8\u53D1\u5E03", "\u884C\u4E1A\u516C\u5F00\u62DB\u8058\u4E0E\u7ADE\u8058\u516C\u544A\u6C47\u603B", "https://www.china-cba.net/", "verified", "[src:1]")
  ];
  const a7Blocks = [
    bk("paragraph", { text: "\u94F6\u884C\u6821\u62DB\u9762\u8BD5\u7684\u95EE\u9898\u5176\u5B9E\u5F88\u96C6\u4E2D\uFF0C\u51C6\u5907\u597D\u6846\u67B6\u6BD4\u80CC\u7B54\u6848\u6709\u7528\u3002" }),
    bk("heading", { text: "\u4E09\u4E2A\u9AD8\u9891\u65B9\u5411" }),
    bk("list", {
      items: [
        "\u4E3A\u4EC0\u4E48\u9009\u94F6\u884C\uFF1A\u8BB2\u6E05\u4F60\u4E86\u89E3\u8FD9\u5BB6\u94F6\u884C\u7684\u54EA\u5757\u4E1A\u52A1",
        "\u6297\u538B\u80FD\u529B\uFF1A\u7528\u4E00\u4E2A\u5177\u4F53\u573A\u666F\u8BB2\u4F60\u600E\u4E48\u625B\u4F4F\u6307\u6807",
        "\u56E2\u961F\u534F\u4F5C\uFF1A\u8BB2\u4F60\u5982\u4F55\u534F\u8C03\u4E00\u4E2A\u610F\u89C1\u4E0D\u4E00\u81F4\u7684\u5C0F\u7EC4"
      ]
    }),
    bk("paragraph", { text: "\u9762\u8BD5\u6D41\u7A0B\u4E0E\u73AF\u8282\u4EE5\u5404\u5206\u884C\u5F53\u5E74\u901A\u77E5\u4E3A\u51C6 [src:1]\u3002" })
  ];
  const a7Facts = [
    ft("\u94F6\u884C\u6821\u62DB\u9762\u8BD5\u73AF\u8282\u7531\u5404\u5206\u884C\u81EA\u884C\u7EC4\u7EC7\uFF0C\u6D41\u7A0B\u4EE5\u901A\u77E5\u4E3A\u51C6", "\u884C\u4E1A\u516C\u5F00\u62DB\u8058\u7B80\u7AE0\u6C47\u603B", "https://www.china-cba.net/", "verified", "[src:1]")
  ];
  const drafts = [
    {
      id: "ar_fund_vs_sec",
      title: "\u57FA\u91D1\u4ECE\u4E1A vs \u8BC1\u5238\u4ECE\u4E1A\uFF1A\u94F6\u884C\u4EBA\u5148\u8003\u54EA\u672C\u66F4\u5408\u9002",
      platform: "wechat",
      topicId: "tp_fund_vs_sec",
      blocks: a1Blocks,
      styleId: "business-classic",
      status: "DRAFT",
      facts: a1Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: created,
      updatedAt: updated
    },
    {
      id: "ar_campus_first_year",
      title: "\u6821\u62DB\u8FDB\u94F6\u884C\u9996\u5E74\uFF1A\u5148\u8003\u54EA\u672C\u8BC1\uFF0C\u600E\u4E48\u6392\u671F",
      platform: "wechat",
      topicId: "tp_campus_first_year",
      blocks: a2Blocks,
      styleId: "academic-rigor",
      status: "HUMAN_REVIEWED",
      facts: a2Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-5),
      updatedAt: dateTimeOffset(-1)
    },
    {
      id: "ar_teller_to_rm",
      title: "\u67DC\u5458\u8F6C\u5C97\u5BA2\u6237\u7ECF\u7406\u7684\u8BC1\u4E66\u6E05\u5355",
      platform: "xhs",
      topicId: "tp_teller_to_rm",
      blocks: a3Blocks,
      styleId: "vibrant-youth",
      status: "FACT_CHECKED",
      facts: a3Facts,
      returnCount: 0,
      aiLabel: true,
      xhs: {
        tags: ["\u94F6\u884C\u4EBA", "\u8003\u8BC1\u89C4\u5212", "\u67DC\u5458\u8F6C\u5C97", "\u804C\u4E1A\u53D1\u5C55", "\u91D1\u878D\u8BC1\u4E66"],
        coverTitle: "\u67DC\u5458\u8F6C\u5C97\u5BA2\u6237\u7ECF\u7406\n\u5148\u8865\u8FD9 3 \u5F20\u8BC1"
      },
      createdAt: dateTimeOffset(-3),
      updatedAt: dateTimeOffset(-1)
    },
    {
      id: "ar_monthly_plan",
      title: "\u94F6\u884C\u4EBA\u7684\u6708\u5EA6\u5B66\u4E60\u8BA1\u5212\uFF1A\u6BCF\u5929 40 \u5206\u949F\u600E\u4E48\u6392",
      platform: "wechat",
      topicId: "tp_monthly_plan",
      blocks: a4Blocks,
      styleId: "elegant-reading",
      status: "READY",
      facts: a4Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-2),
      updatedAt: dateTimeOffset(-1)
    },
    {
      id: "ar_afp_cfp",
      title: "AFP \u4E0E CFP\uFF1A\u7406\u8D22\u5C97\u7684\u6295\u5165\u4EA7\u51FA\u600E\u4E48\u7B97",
      platform: "wechat",
      topicId: "tp_afp_cfp",
      blocks: a5Blocks,
      styleId: "minimal-luxury",
      status: "SCHEDULED",
      facts: a5Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-4),
      updatedAt: dateTimeOffset(-1)
    },
    {
      id: "ar_branch_to_hq",
      title: "\u4ECE\u67DC\u9762\u5230\u603B\u884C\uFF1A3 \u5E74\u664B\u5347\u8DEF\u5F84\u4E0A\u7684 5 \u4E2A\u5173\u952E\u52A8\u4F5C",
      platform: "wechat",
      blocks: a6Blocks,
      styleId: "business-classic",
      status: "PUBLISHED",
      facts: a6Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-9),
      updatedAt: dateTimeOffset(-3),
      shareToken: "s2026banker"
    },
    {
      id: "ar_interview_20",
      title: "\u94F6\u884C\u9762\u8BD5\u9AD8\u9891\u95EE\u9898\uFF1A\u9644\u56DE\u7B54\u6846\u67B6",
      platform: "xhs",
      blocks: a7Blocks,
      styleId: "tech-future",
      status: "PUBLISHED",
      facts: a7Facts,
      returnCount: 0,
      aiLabel: true,
      xhs: {
        tags: ["\u94F6\u884C\u9762\u8BD5", "\u6821\u62DB", "\u94F6\u884C\u4EBA", "\u6C42\u804C\u5E72\u8D27"],
        coverTitle: "\u94F6\u884C\u9762\u8BD5\n\u4E09\u4E2A\u9AD8\u9891\u65B9\u5411"
      },
      createdAt: dateTimeOffset(-7),
      updatedAt: dateTimeOffset(-5)
    }
  ];
  return drafts.map((a) => {
    const withCompliance = {
      ...a,
      compliance: checkArticleCompliance(a, COMPLIANCE_WORDS)
    };
    return {
      ...withCompliance,
      fingerprint: fingerprintArticle(withCompliance)
    };
  });
}
function buildReferences() {
  return [
    {
      id: "rf_wx_1",
      title: "\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8003\u8BD5\uFF0C\u4E24\u4E2A\u79D1\u76EE\u8FD9\u6837\u642D\u914D\u66F4\u7701\u65F6\u95F4",
      platform: "wechat",
      likes: 1280,
      collects: 2460,
      comments: 96,
      score: 91,
      tags: ["\u94F6\u884C\u4ECE\u4E1A", "\u5907\u8003", "\u8003\u8BC1\u89C4\u5212"],
      summary: "\u7528\u300C\u5148\u6CD5\u89C4\u540E\u5B9E\u52A1\u300D\u7684\u642D\u914D\u903B\u8F91\u8BB2\u6E05\u4E24\u79D1\u7684\u5148\u540E\u987A\u5E8F\uFF0C\u5E76\u7528\u4E09\u6BB5\u5F0F\u5C0F\u8282\u627F\u63A5\u6559\u6750\u76EE\u5F55\u3002",
      credibility: "\u793A\u4F8B\u6570\u636E",
      angleSuggest: "\u628A\u300C\u79D1\u76EE\u642D\u914D\u300D\u6362\u6210\u300C\u5C97\u4F4D \xD7 \u79D1\u76EE\u300D\u7684\u77E9\u9635\uFF0C\u8BB2\u6E05\u695A\u4E0D\u540C\u6761\u7EBF\u8BE5\u62A5\u54EA\u4E00\u79D1\u3002"
    },
    {
      id: "rf_wx_2",
      title: "\u6821\u62DB\u8FDB\u94F6\u884C\u540E\uFF0C\u6211\u5728\u8F6E\u5C97\u671F\u505A\u5BF9\u4E86\u4E09\u4EF6\u4E8B",
      platform: "wechat",
      likes: 860,
      collects: 1420,
      comments: 74,
      score: 84,
      tags: ["\u6821\u62DB", "\u8F6E\u5C97", "\u804C\u4E1A\u6210\u957F"],
      summary: "\u7B2C\u4E00\u4EBA\u79F0\u53D9\u4E8B\uFF0C\u6309\u65F6\u95F4\u987A\u5E8F\u4E32\u8D77\u4E09\u4E2A\u52A8\u4F5C\uFF0C\u7ED3\u5C3E\u7528\u4E00\u53E5\u8BDD\u603B\u7ED3\u65B9\u6CD5\u8BBA\u3002",
      credibility: "\u793A\u4F8B\u6570\u636E",
      angleSuggest: "\u6539\u5199\u6210\u300C\u65F6\u95F4\u8F74\u6E05\u5355\u4F53\u300D\uFF0C\u6BCF\u6BB5\u65F6\u95F4\u53EA\u7ED9\u4E00\u4E2A\u52A8\u4F5C\uFF0C\u9002\u914D\u5C0F\u7EA2\u4E66\u5361\u7247\u3002"
    },
    {
      id: "rf_wx_3",
      title: "\u94F6\u884C\u5C97\u4F4D\u89E3\u6790\uFF1A\u67DC\u9762\u3001\u5BF9\u516C\u3001\u96F6\u552E\u5206\u522B\u9700\u8981\u4EC0\u4E48\u8BC1",
      platform: "wechat",
      likes: 2140,
      collects: 3810,
      comments: 152,
      score: 93,
      tags: ["\u5C97\u4F4D\u89E3\u6790", "\u8BC1\u4E66", "\u94F6\u884C\u4EBA"],
      summary: "\u4E09\u6761\u6761\u7EBF\u5E73\u884C\u5BF9\u6BD4\uFF0C\u6BCF\u6BB5\u4EE5\u4E00\u53E5\u7ED3\u8BBA\u5F00\u5934\uFF0C\u8868\u683C\u627F\u63A5\u7EC6\u8282\uFF0C\u9002\u5408\u957F\u6587\u9605\u8BFB\u3002",
      credibility: "\u516C\u5F00\u6570\u636E",
      angleSuggest: "\u62C6\u6210 3 \u7BC7\u5206\u6761\u7EBF\u5355\u7BC7\uFF0C\u6BCF\u7BC7\u914D\u4E00\u5F20\u5361\u7247\u56FE\u96C6\uFF0C\u5F62\u6210\u7CFB\u5217\u5316\u9009\u9898\u3002"
    },
    {
      id: "rf_wx_4",
      title: "\u5728\u804C\u5907\u8003\u7684 90 \u5929\u8282\u594F\u8868",
      platform: "wechat",
      likes: 640,
      collects: 1980,
      comments: 43,
      score: 82,
      tags: ["\u5B66\u4E60\u65B9\u6CD5", "\u65F6\u95F4\u7BA1\u7406"],
      summary: "\u4EE5\u5468\u4E3A\u5355\u4F4D\u62C6\u89E3\u4EFB\u52A1\uFF0C\u914D\u4E00\u5F20\u8282\u594F\u8868\uFF0C\u91CD\u70B9\u5728\u300C\u5B8C\u4E0D\u6210\u65F6\u5982\u4F55\u7F29\u91CF\u300D\u3002",
      credibility: "\u793A\u4F8B\u6570\u636E",
      angleSuggest: "\u628A 90 \u5929\u6539\u6210\u300C\u6708\u5EA6\u5FAA\u73AF\u300D\uFF0C\u66F4\u9002\u5408\u6301\u7EED\u66F4\u65B0\uFF0C\u8BFB\u8005\u53EF\u6309\u6708\u6536\u85CF\u3002"
    },
    {
      id: "rf_xhs_1",
      title: "\u67DC\u5458\u8F6C\u5BA2\u6237\u7ECF\u7406\uFF0C\u6211\u5148\u8865\u4E86\u8FD9\u4E09\u5F20\u8BC1",
      platform: "xhs",
      likes: 3400,
      collects: 5200,
      comments: 210,
      score: 90,
      tags: ["\u94F6\u884C\u4EBA", "\u67DC\u5458\u8F6C\u5C97", "\u8BC1\u4E66\u6E05\u5355"],
      summary: "\u5C01\u9762\u7528\u300C3 \u5F20\u8BC1\u300D\u505A\u94A9\u5B50\uFF0C\u6B63\u6587\u6BCF\u5F20\u5361\u7247\u8BB2\u4E00\u5F20\u8BC1\uFF0C\u7ED3\u8BBA\u524D\u7F6E\uFF0C\u9002\u5408\u56FE\u6587\u6ED1\u52A8\u3002",
      credibility: "\u516C\u5F00\u6570\u636E",
      angleSuggest: "\u540C\u4E00\u89D2\u5EA6\u6362\u6210\u300C\u8F6C\u5C97\u5931\u8D25\u7684\u4E24\u4E2A\u539F\u56E0\u300D\uFF0C\u7528\u53CD\u4F8B\u53D9\u4E8B\u505A\u5DEE\u5F02\u3002"
    },
    {
      id: "rf_xhs_2",
      title: "\u94F6\u884C\u9762\u8BD5\u88AB\u95EE\u5230\u6307\u6807\u538B\u529B\uFF0C\u6211\u662F\u8FD9\u4E48\u7B54\u7684",
      platform: "xhs",
      likes: 2100,
      collects: 3100,
      comments: 168,
      score: 86,
      tags: ["\u94F6\u884C\u9762\u8BD5", "\u6821\u62DB", "\u7B54\u9898\u6846\u67B6"],
      summary: "\u7ED9\u51FA\u300C\u627F\u8BA4\u2014\u62C6\u89E3\u2014\u884C\u52A8\u300D\u4E09\u6BB5\u5F0F\u56DE\u7B54\u6846\u67B6\uFF0C\u914D\u4E24\u6BB5\u53E3\u8BED\u5316\u793A\u8303\u3002",
      credibility: "\u793A\u4F8B\u6570\u636E",
      angleSuggest: "\u6269\u5C55\u6210 5 \u4E2A\u9AD8\u9891\u95EE\u9898\u7684\u6846\u67B6\u5408\u96C6\uFF0C\u7528 6 \u5F20\u5361\u7247\u4E00\u6761\u7B14\u8BB0\u53D1\u5B8C\u3002"
    },
    {
      id: "rf_xhs_3",
      title: "\u6BCF\u5929 40 \u5206\u949F\uFF0C\u4E24\u4E2A\u6708\u8FC7\u4E00\u95E8\u91D1\u878D\u8BC1\u4E66",
      platform: "xhs",
      likes: 4200,
      collects: 6400,
      comments: 240,
      score: 94,
      tags: ["\u5907\u8003\u65E5\u5E38", "\u91D1\u878D\u8BC1\u4E66", "\u65F6\u95F4\u7BA1\u7406"],
      summary: "\u65F6\u95F4\u8868 + \u622A\u56FE\u5F0F\u8BB0\u5F55\uFF0C\u771F\u5B9E\u611F\u5F3A\uFF1B\u6CE8\u610F\u907F\u514D\u627F\u8BFA\u6027\u8868\u8FF0\u4E0E\u4EFB\u4F55\u300C\u5305\u8FC7\u300D\u6697\u793A\u3002",
      credibility: "\u516C\u5F00\u6570\u636E",
      angleSuggest: "\u53EA\u66F4\u6362\u4E3A\u300C\u8003\u8BD5\u65E5\u5386\u300D\u89D2\u5EA6\uFF0C\u5F3A\u8C03\u8282\u70B9\u800C\u4E0D\u662F\u627F\u8BFA\u3002"
    },
    {
      id: "rf_xhs_4",
      title: "\u94F6\u884C\u65B0\u4EBA\u7684\u7B2C\u4E00\u4EFD\u5DE5\u4F5C\u6E05\u5355\uFF0C\u6211\u6253\u5370\u8D34\u684C\u524D",
      platform: "xhs",
      likes: 1500,
      collects: 2700,
      comments: 88,
      score: 79,
      tags: ["\u94F6\u884C\u65B0\u4EBA", "\u804C\u573A\u6E05\u5355"],
      summary: "\u6E05\u5355\u4F53\u7B14\u8BB0\uFF0C10 \u6761\u4EE5\u5185\uFF0C\u6BCF\u6761\u4E0D\u8D85\u8FC7 20 \u5B57\uFF0C\u5C01\u9762\u7EDF\u4E00\u5E95\u8272\u3002",
      credibility: "\u793A\u4F8B\u6570\u636E",
      angleSuggest: "\u6539\u5199\u4E3A\u300C\u9996\u5E74\u6210\u957F\u6E05\u5355\u300D\uFF0C\u628A\u6E05\u5355\u4E0E\u8BC1\u4E66\u6392\u671F\u7ED1\u5B9A\uFF0C\u5F62\u6210\u8FDE\u7EED\u6027\u5185\u5BB9\u3002"
    }
  ];
}
function buildPublishRecords() {
  return [
    {
      id: uid("pb"),
      articleId: "ar_afp_cfp",
      platform: "wechat",
      title: "AFP \u4E0E CFP\uFF1A\u7406\u8D22\u5C97\u7684\u6295\u5165\u4EA7\u51FA\u600E\u4E48\u7B97",
      scheduledAt: `${dayOffset(1)} 09:00`,
      status: "scheduled",
      exportType: "wechat-html"
    },
    {
      id: uid("pb"),
      articleId: "ar_branch_to_hq",
      platform: "wechat",
      title: "\u4ECE\u67DC\u9762\u5230\u603B\u884C\uFF1A3 \u5E74\u664B\u5347\u8DEF\u5F84\u4E0A\u7684 5 \u4E2A\u5173\u952E\u52A8\u4F5C",
      publishedAt: `${dayOffset(-3)} 08:30`,
      status: "published",
      exportType: "wechat-html"
    },
    {
      id: uid("pb"),
      articleId: "ar_interview_20",
      platform: "xhs",
      title: "\u94F6\u884C\u9762\u8BD5\u9AD8\u9891\u95EE\u9898\uFF1A\u9644\u56DE\u7B54\u6846\u67B6",
      publishedAt: `${dayOffset(-5)} 20:10`,
      status: "published",
      exportType: "xhs-html"
    }
  ];
}
function buildMetrics() {
  const rows = [];
  const push = (articleId, title, platform, offset, fields) => {
    rows.push({ id: uid("mr"), articleId, title, platform, date: dayOffset(offset), fields });
  };
  const wxSeed = [
    [-6, 1420, 62, 28, 11],
    [-5, 1860, 84, 36, 16],
    [-4, 2240, 96, 44, 19],
    [-3, 2680, 118, 52, 24],
    [-2, 3020, 131, 61, 27]
  ];
  wxSeed.forEach(([offset, reads, likes, shares, followers], i) => {
    push("ar_branch_to_hq", "\u4ECE\u67DC\u9762\u5230\u603B\u884C\uFF1A3 \u5E74\u664B\u5347\u8DEF\u5F84\u4E0A\u7684 5 \u4E2A\u5173\u952E\u52A8\u4F5C", "wechat", offset, {
      reads: reads + i * 30,
      likes,
      shares,
      followers
    });
  });
  push(void 0, "\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8BC1\u8003\u4EC0\u4E48\uFF1A\u4E24\u79D1\u7ED3\u6784\u4E00\u6B21\u8BB2\u6E05", "wechat", -4, {
    reads: 980,
    likes: 44,
    shares: 19,
    followers: 8
  });
  push(void 0, "\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8BC1\u8003\u4EC0\u4E48\uFF1A\u4E24\u79D1\u7ED3\u6784\u4E00\u6B21\u8BB2\u6E05", "wechat", -2, {
    reads: 1190,
    likes: 51,
    shares: 22,
    followers: 10
  });
  const xhsSeed = [
    [-5, 1640, 186, 42, 128],
    [-4, 2180, 232, 55, 164],
    [-3, 2760, 271, 63, 208],
    [-2, 3210, 318, 71, 246]
  ];
  xhsSeed.forEach(([offset, views, likes, comments, collects]) => {
    push("ar_interview_20", "\u94F6\u884C\u9762\u8BD5\u9AD8\u9891\u95EE\u9898\uFF1A\u9644\u56DE\u7B54\u6846\u67B6", "xhs", offset, {
      views,
      likes,
      comments,
      collects
    });
  });
  push(void 0, "\u67DC\u5458\u8F6C\u5C97\u8981\u4E0D\u8981\u8003 AFP\uFF1F", "xhs", -3, { views: 1260, likes: 142, comments: 26, collects: 98 });
  push(void 0, "\u67DC\u5458\u8F6C\u5C97\u8981\u4E0D\u8981\u8003 AFP\uFF1F", "xhs", -1, { views: 1680, likes: 180, comments: 31, collects: 132 });
  return rows;
}
function buildRecordLogs() {
  return [
    {
      id: uid("lg"),
      time: dateTimeOffset(-62, -3),
      type: "\u7CFB\u7EDF",
      title: "\u521D\u59CB\u5316\u5185\u5BB9\u8FD0\u8425\u5E73\u53F0\uFF1A\u5BFC\u5165 6 \u5957\u6392\u7248\u98CE\u683C\u4E0E\u5408\u89C4\u8BCD\u5E93",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7BA1\u7406\u5458"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-55),
      type: "\u6587\u7AE0",
      title: "\u521B\u5EFA\u6587\u7AE0\uFF1A\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8BC1\u8003\u4EC0\u4E48\uFF1A\u4E24\u79D1\u7ED3\u6784\u4E00\u6B21\u8BB2\u6E05",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-41, -2),
      type: "\u53D1\u5E03",
      title: "\u516C\u4F17\u53F7\u53D1\u5E03\uFF1A\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8BC1\u8003\u4EC0\u4E48\uFF1A\u4E24\u79D1\u7ED3\u6784\u4E00\u6B21\u8BB2\u6E05",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-6, -2),
      type: "\u9009\u9898",
      title: "\u751F\u6210\u4ECA\u65E5 3 \u6761\u7206\u6B3E\u9009\u9898\u63A8\u8350\uFF08\u8003\u8BC1\u89C4\u5212 / \u6821\u62DB\u6C42\u804C / \u804C\u4E1A\u53D1\u5C55\uFF09",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7CFB\u7EDF"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-5),
      type: "\u6587\u7AE0",
      title: "\u521B\u5EFA\u8BBE\u4E3A\u300C\u6821\u62DB\u8FDB\u94F6\u884C\u9996\u5E74\uFF1A\u5148\u8003\u54EA\u672C\u8BC1\uFF0C\u600E\u4E48\u6392\u671F\u300D",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-5),
      type: "\u6838\u67E5",
      title: "\u4E8B\u5B9E\u6838\u67E5\u901A\u8FC7\uFF1A3 / 3 \u8BBA\u65AD\u5DF2\u7ED1\u5B9A\u6743\u5A01\u6765\u6E90",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-4),
      type: "\u5408\u89C4",
      title: "\u5408\u89C4\u9884\u68C0\u901A\u8FC7\uFF1A\u672A\u547D\u4E2D\u7981\u8BED\u8BCD\u5E93",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7CFB\u7EDF"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-4),
      type: "\u590D\u6838",
      title: "\u4EBA\u5DE5\u590D\u6838\u901A\u8FC7\uFF1A\u6821\u62DB\u8FDB\u94F6\u884C\u9996\u5E74\uFF08\u5DF2\u8BB0\u5F55\u590D\u6838\u4EBA\uFF09",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u5BA1\u6838\u4EBA A"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-3),
      type: "\u53D1\u5E03",
      title: "\u516C\u4F17\u53F7\u53D1\u5E03\uFF1A\u4ECE\u67DC\u9762\u5230\u603B\u884C\uFF1A3 \u5E74\u664B\u5347\u8DEF\u5F84\u4E0A\u7684 5 \u4E2A\u5173\u952E\u52A8\u4F5C",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-3),
      type: "\u6570\u636E",
      title: "\u5F55\u5165\u516C\u4F17\u53F7\u6570\u636E\uFF1A\u9605\u8BFB / \u70B9\u8D5E / \u5728\u770B\xB7\u5206\u4EAB / \u6DA8\u7C89",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u6570\u636E\u7EC4"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-2),
      type: "\u53D1\u5E03",
      title: "\u5C0F\u7EA2\u4E66\u53D1\u5E03\uFF1A\u94F6\u884C\u9762\u8BD5\u9AD8\u9891\u95EE\u9898\uFF1A\u9644\u56DE\u7B54\u6846\u67B6",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-1),
      type: "\u9009\u9898",
      title: "\u5FFD\u7565\u9009\u9898\uFF1A\u94F6\u884C\u9762\u8BD5\u81EA\u6211\u4ECB\u7ECD 3 \u5206\u949F\u6A21\u677F",
      status: "\u5DF2\u5FFD\u7565",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(-1, 1),
      type: "\u5408\u89C4",
      title: "\u5408\u89C4\u9884\u68C0\u963B\u65AD\uFF1A\u8349\u7A3F\u547D\u4E2D\u9AD8\u5371\u8BCD 1 \u5904\uFF08\u5DF2\u63D0\u793A\u4FEE\u6539\uFF09",
      status: "\u5DF2\u963B\u65AD",
      operator: "\u7CFB\u7EDF"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(0, -3),
      type: "\u6838\u67E5",
      title: "\u5F85\u5904\u7406\uFF1A\u57FA\u91D1\u4ECE\u4E1A vs \u8BC1\u5238\u4ECE\u4E1A \u4ECD\u6709 1 \u6761\u8BBA\u65AD\u672A\u6838\u5B9E",
      status: "\u5F85\u5904\u7406",
      operator: "\u7F16\u8F91\u90E8"
    },
    {
      id: uid("lg"),
      time: dateTimeOffset(0, -1),
      type: "\u7CFB\u7EDF",
      title: "\u7CFB\u7EDF\u8BBE\u7F6E\uFF1A\u5408\u89C4\u8BCD\u5E93\u4E0E\u5E73\u53F0\u89C4\u5219\u5DF2\u540C\u6B65",
      status: "\u5DF2\u5B8C\u6210",
      operator: "\u7BA1\u7406\u5458"
    }
  ];
}
function buildImages() {
  return [
    { id: uid("img"), url: "https://picsum.photos/seed/wxops-cover-01/900/500", name: "\u5C01\u9762 \xB7 \u5546\u52A1\u85CF\u84DD", createdAt: dateTimeOffset(-6) },
    { id: uid("img"), url: "https://picsum.photos/seed/wxops-cert-02/900/500", name: "\u914D\u56FE \xB7 \u8BC1\u4E66\u4E0E\u7B14\u8BB0\u672C", createdAt: dateTimeOffset(-4) },
    { id: uid("img"), url: "https://picsum.photos/seed/wxops-desk-03/900/500", name: "\u914D\u56FE \xB7 \u5907\u8003\u4E66\u684C", createdAt: dateTimeOffset(-2) }
  ];
}
function buildSeedData() {
  const articles = buildArticles();
  const images = buildImages();
  const logs = buildRecordLogs();
  return {
    articles,
    topics: buildTopics(),
    references: buildReferences(),
    publishRecords: buildPublishRecords(),
    metrics: buildMetrics(),
    recordLogs: logs,
    complianceWords: COMPLIANCE_WORDS,
    platformRules: PLATFORM_RULES,
    images,
    brand: {
      name: "\u94F6\u884C\u4EBA\u8003\u8BC1\u4E0E\u804C\u4E1A\u6210\u957F",
      primary: "#1F3A5F",
      accent: "#C9A063",
      slogan: "\u8BA9\u6BCF\u4E00\u672C\u8BC1\u4E66\u90FD\u7B97\u6570"
    },
    defaultStyleId: "business-classic",
    aiLabelEnabled: true,
    aiLabelTemplate: "\u672C\u6587\u7531 AI \u8F85\u52A9\u751F\u6210\uFF0C{state}\u3002",
    topicRotation: 3
  };
}

// src/lib/xhs.ts
var CARD_MAX_CHARS = 200;
var CARD_MAX_LINES = 6;
var COVER_SUBTITLE_LEN = 42;
function flattenBlocks(blocks) {
  const lines = [];
  blocks.forEach((block) => {
    switch (block.type) {
      case "heading":
        if (block.text && block.text.trim()) lines.push({ text: block.text.trim(), weight: 1 });
        break;
      case "paragraph":
      case "quote":
      case "callout":
        if (block.text && block.text.trim()) lines.push({ text: block.text.trim(), weight: 1 });
        break;
      case "list":
        ;
        (block.items ?? []).filter((item) => item.trim().length > 0).forEach((item) => lines.push({ text: `\xB7 ${item.trim()}`, weight: 1 }));
        break;
      case "image":
        lines.push({ text: `\uFF3B\u914D\u56FE\uFF3D${block.caption ?? ""}`.trim(), weight: 1 });
        break;
      case "divider":
        break;
      default:
        break;
    }
  });
  return lines;
}
function xhsBodyText(blocks) {
  return flattenBlocks(blocks).map((l) => l.text).join("\n");
}
function xhsBodyLength(blocks) {
  return xhsBodyText(blocks).length;
}
function paginateXhsCards(title, coverTitle, blocks) {
  const lines = flattenBlocks(blocks);
  const cards = [];
  const coverMain = (coverTitle || title || "\u672A\u547D\u540D\u7B14\u8BB0").trim();
  const subtitleSource = lines[0]?.text ?? "";
  const cover = {
    index: 0,
    kind: "cover",
    title: coverMain,
    lines: subtitleSource ? [subtitleSource.slice(0, COVER_SUBTITLE_LEN)] : []
  };
  cards.push(cover);
  let current = [];
  let chars = 0;
  const flush = () => {
    if (current.length === 0) return;
    cards.push({ index: cards.length, kind: "content", title: coverMain, lines: current });
    current = [];
    chars = 0;
  };
  lines.forEach(({ text }) => {
    const len = text.length;
    if (current.length > 0 && (chars + len > CARD_MAX_CHARS || current.length >= CARD_MAX_LINES)) {
      flush();
    }
    current.push(text);
    chars += len;
  });
  flush();
  return cards;
}

// src/lib/guards.ts
var REVIEW_LOCKED_STATUS = ["HUMAN_REVIEWED", "READY", "SCHEDULED", "PUBLISHED"];
var REVIEW_ELIGIBLE_STATUS = ["DRAFT", "FACT_CHECKED", "COMPLIANCE_PASSED", "REJECTED"];
function eligibleForReview(status) {
  return REVIEW_ELIGIBLE_STATUS.includes(status);
}
function isReviewLocked(status) {
  return REVIEW_LOCKED_STATUS.includes(status);
}
function factsReady(article) {
  const total = article.facts.length;
  const verified = article.facts.filter((f) => f.status === "verified").length;
  if (total === 0) {
    return { ok: false, total, verified, message: "\u5C1A\u672A\u6DFB\u52A0\u4E8B\u5B9E\u8BBA\u65AD\uFF0C\u8BF7\u5148\u8865\u5145\u5E76\u7ED1\u5B9A\u6743\u5A01\u6765\u6E90" };
  }
  if (verified < total) {
    const disputed = article.facts.filter((f) => f.status === "disputed").length;
    const unverified = article.facts.filter((f) => f.status === "unverified").length;
    return {
      ok: false,
      total,
      verified,
      message: `\u4ECD\u6709 ${total - verified} \u6761\u8BBA\u65AD\u672A\u6838\u5B9E\uFF08\u672A\u6838\u5B9E ${unverified} / \u5B58\u7591 ${disputed}\uFF09`
    };
  }
  return { ok: true, total, verified, message: "\u5168\u90E8\u8BBA\u65AD\u5747\u5DF2\u7ED1\u5B9A\u6743\u5A01\u6765\u6E90" };
}
function ruleNumber(rules, key, fallback) {
  const rule = rules?.find((r) => r.key === key);
  const parsed = Number(rule?.value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
function resolvePlatformLimits(platform, rules) {
  const base = PLATFORM_LIMITS[platform];
  if (!rules || rules.length === 0) return { ...base };
  return {
    title: ruleNumber(rules, `${platform}.title.max`, base.title),
    body: ruleNumber(rules, `${platform}.body.max`, base.body),
    cards: platform === "xhs" ? ruleNumber(rules, "xhs.cards.max", base.cards) : base.cards,
    tags: platform === "xhs" ? ruleNumber(rules, "xhs.tags.max", base.tags) : base.tags
  };
}
function checkPlatformLimits(article, rules) {
  const limits = resolvePlatformLimits(article.platform, rules);
  const over = [];
  const counts = { title: article.title.length, body: 0, cards: 0, tags: 0 };
  if (counts.title > limits.title) over.push(`\u6807\u9898 ${counts.title}/${limits.title} \u5B57`);
  if (article.platform === "xhs") {
    counts.body = xhsBodyLength(article.blocks);
    counts.cards = paginateXhsCards(article.title, article.xhs?.coverTitle ?? article.title, article.blocks).length;
    counts.tags = (article.xhs?.tags ?? []).length;
    if (counts.body > limits.body) over.push(`\u6B63\u6587 ${counts.body}/${limits.body} \u5B57\u7B26`);
    if (counts.cards > limits.cards) over.push(`\u56FE\u96C6 ${counts.cards}/${limits.cards} \u5F20`);
    if (counts.tags > limits.tags) over.push(`\u8BDD\u9898 ${counts.tags}/${limits.tags} \u4E2A`);
  }
  return { ok: over.length === 0, over, limits, counts };
}
function canBeReady(article, words, rules) {
  const reasons = [];
  const facts = factsReady(article);
  if (!facts.ok) reasons.push(`\u4E8B\u5B9E\u6838\u67E5\u672A\u901A\u8FC7\uFF1A${facts.message}`);
  const compliance = runComplianceCheck(collectArticleText(article), words);
  if (compliance.level === "block") {
    const hitWords = Array.from(new Set(compliance.hits.filter((h) => h.level === "block").map((h) => h.word)));
    reasons.push(`\u5408\u89C4\u5B9E\u65F6\u590D\u68C0\u547D\u4E2D\u9AD8\u5371\u8BCD\uFF1A${hitWords.join("\u3001")}`);
  }
  if (article.aiLabel !== true) reasons.push("\u9700\u5F00\u542F AI \u8F85\u52A9\u751F\u6210\u6807\u8BC6");
  if (!article.title.trim()) reasons.push("\u6807\u9898\u4E0D\u80FD\u4E3A\u7A7A");
  if (article.platform === "xhs") {
    const limits = checkPlatformLimits(article, rules);
    if (!limits.ok) reasons.push(`\u5C0F\u7EA2\u4E66\u5E73\u53F0\u9650\u5236\uFF1A${limits.over.join(" / ")}`);
  }
  return { ok: reasons.length === 0, reasons, compliance };
}
function liveCompliance(article, words) {
  return runComplianceCheck(collectArticleText(article), words);
}

// src/lib/storage.ts
var STORAGE_KEY = "wxops:v1";
function createMemoryAdapter() {
  const store = /* @__PURE__ */ new Map();
  return {
    name: "memory",
    getItem: (key) => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    }
  };
}
function createLocalAdapter() {
  const fallback = createMemoryAdapter();
  const available = (() => {
    try {
      const probe = "__wxops_probe__";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      return true;
    } catch {
      return false;
    }
  })();
  if (!available) return fallback;
  return {
    name: "localStorage",
    getItem: (key) => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return fallback.getItem(key);
      }
    },
    setItem: (key, value) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        fallback.setItem(key, value);
      }
    },
    removeItem: (key) => {
      try {
        window.localStorage.removeItem(key);
      } catch {
        fallback.removeItem(key);
      }
    }
  };
}
var activeAdapter = typeof window === "undefined" ? createMemoryAdapter() : createLocalAdapter();
function getStorageAdapter() {
  return activeAdapter;
}

// src/store/useAppStore.ts
function canWrite(role) {
  return role === "ADMIN" || role === "EDITOR";
}
function canAdmin(role) {
  return role === "ADMIN";
}
var ROLE_LABEL = {
  ADMIN: "\u7BA1\u7406\u5458",
  EDITOR: "\u7F16\u8F91",
  VIEWER: "\u67E5\u770B\u8005"
};
function operatorOf(role) {
  if (role === "ADMIN") return "\u7BA1\u7406\u5458";
  if (role === "EDITOR") return "\u7F16\u8F91\u90E8";
  return "\u67E5\u770B\u8005";
}
var MAX_RETURN = 3;
var MAX_RETURN_COUNT = MAX_RETURN;
function mutateArticle(current, patch) {
  const structuralKeys = [
    "title",
    "blocks",
    "platform",
    "xhs",
    "aiLabel",
    "aiLabelText",
    "facts"
  ];
  const isStructural = structuralKeys.some((key) => patch[key] !== void 0);
  const next = { ...current, ...patch, updatedAt: now() };
  if (!isStructural) {
    next.fingerprint = current.fingerprint ?? fingerprintArticle(current);
    return { next, invalidated: false };
  }
  const oldFp = current.fingerprint ?? fingerprintArticle(current);
  const newFp = fingerprintArticle(next);
  if (newFp === oldFp) {
    next.fingerprint = newFp;
    return { next, invalidated: false };
  }
  next.compliance = void 0;
  next.fingerprint = void 0;
  if (current.status !== "DRAFT") {
    if (isReviewLocked(current.status)) {
      next.returnCount = Math.min(MAX_RETURN, current.returnCount + 1);
    }
    next.status = "DRAFT";
  }
  return { next, invalidated: true };
}
function cancelScheduled(records, articleId) {
  return records.filter((r) => !(r.articleId === articleId && r.status === "scheduled"));
}
function resetArticleCaches(articles) {
  return articles.map(
    (a) => a.compliance === void 0 && a.fingerprint === void 0 ? a : { ...a, compliance: void 0, fingerprint: void 0 }
  );
}
function applyArticleMutation(state, id, patch) {
  const current = state.articles.find((a) => a.id === id);
  if (!current) return null;
  const { next, invalidated } = mutateArticle(current, patch);
  return {
    articles: state.articles.map((a) => a.id === id ? next : a),
    publishRecords: invalidated ? cancelScheduled(state.publishRecords, id) : state.publishRecords,
    invalidated,
    reverted: invalidated && current.status !== "DRAFT"
  };
}
function commitArticleMutation(get, set, id, patch) {
  const state = get();
  const applied = applyArticleMutation(state, id, patch);
  if (!applied) return false;
  set({
    articles: applied.articles,
    publishRecords: applied.publishRecords,
    toast: applied.reverted ? { id: uid("ts"), text: "\u5185\u5BB9\u5DF2\u53D8\u66F4\uFF0C\u9700\u91CD\u65B0\u6838\u67E5\uFF08\u72B6\u6001\u5DF2\u56DE\u9000\u4E3A\u8349\u7A3F\uFF09", kind: "warn" } : state.toast
  });
  return true;
}
var seed = buildSeedData();
var useAppStore = create()(
  persist(
    (set, get) => ({
      // ---------- 初始数据（种子） ----------
      articles: seed.articles,
      topics: seed.topics,
      references: seed.references,
      publishRecords: seed.publishRecords,
      metrics: seed.metrics,
      recordLogs: seed.recordLogs,
      recycleBin: [],
      complianceWords: seed.complianceWords,
      platformRules: seed.platformRules,
      styles: STYLE_THEMES,
      images: seed.images,
      brand: seed.brand,
      defaultStyleId: seed.defaultStyleId ?? DEFAULT_STYLE_ID,
      role: "ADMIN",
      aiLabelEnabled: seed.aiLabelEnabled,
      aiLabelTemplate: seed.aiLabelTemplate,
      topicRotation: seed.topicRotation,
      toast: null,
      notify: (text, kind = "info") => set({ toast: { id: uid("ts"), text, kind } }),
      clearToast: () => set({ toast: null }),
      /* ================= 选题 ================= */
      generateTopics: () => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u4EC5\u53EF\u6D4F\u89C8", "warn");
          return [];
        }
        const usedTitles = new Set(state.topics.filter((t) => t.status !== "ignored").map((t) => t.title));
        const picks = [];
        let cursor = state.topicRotation;
        let scanned = 0;
        while (picks.length < 3 && scanned < TOPIC_TEMPLATES.length) {
          const tpl = TOPIC_TEMPLATES[cursor % TOPIC_TEMPLATES.length];
          cursor += 1;
          scanned += 1;
          if (usedTitles.has(tpl.title)) continue;
          picks.push({
            id: uid("tp"),
            title: tpl.title,
            angle: tpl.angle,
            score: tpl.baseScore,
            reasons: tpl.reasons,
            platformFit: tpl.platformFit,
            status: "pending",
            date: today(),
            source: tpl.source,
            category: tpl.category
          });
        }
        if (picks.length === 0) {
          state.notify("\u9009\u9898\u6A21\u677F\u6C60\u5DF2\u7528\u5B8C\uFF0C\u8BF7\u6E05\u7406\u5DF2\u5FFD\u7565/\u5DF2\u91C7\u7EB3\u9009\u9898\u540E\u518D\u751F\u6210", "warn");
          return [];
        }
        set({
          topics: [...picks, ...state.topics],
          topicRotation: cursor % TOPIC_TEMPLATES.length,
          recordLogs: [
            makeLog("\u9009\u9898", `\u751F\u6210\u4ECA\u65E5 ${picks.length} \u6761\u9009\u9898\u63A8\u8350\uFF1A${picks.map((p) => p.category).join(" / ")}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify(`\u5DF2\u751F\u6210 ${picks.length} \u6761\u4ECA\u65E5\u9009\u9898\u63A8\u8350`, "success");
        return picks;
      },
      ensureTodayTopics: () => {
        const state = get();
        if (!canWrite(state.role)) return;
        const pendingToday = state.topics.filter((t) => t.status === "pending" && t.date === today());
        if (pendingToday.length >= 3) return;
        state.generateTopics();
      },
      adoptTopic: (topicId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u91C7\u7EB3\u9009\u9898", "warn");
          return null;
        }
        const topic = state.topics.find((t) => t.id === topicId);
        if (!topic) return null;
        const platform = topic.platformFit[0] ?? "wechat";
        const rawTitle = topic.title;
        const title = platform === "xhs" && rawTitle.length > 20 ? rawTitle.slice(0, 20) : rawTitle;
        const article = {
          id: uid("ar"),
          title,
          platform,
          topicId: topic.id,
          blocks: [
            { id: uid("bk"), type: "paragraph", text: `${topic.angle}\u3002`, factRefs: [] },
            { id: uid("bk"), type: "paragraph", text: "\uFF08\u6B63\u6587\u5F85\u8865\u5145\uFF1A\u8BF7\u56F4\u7ED5\u4E0A\u8FF0\u89D2\u5EA6\u8865\u5145\u8BBA\u636E\uFF0C\u5E76\u4E3A\u6BCF\u4E2A\u4E8B\u5B9E\u8BBA\u65AD\u7ED1\u5B9A\u6743\u5A01\u6765\u6E90\uFF09", factRefs: [] }
          ],
          styleId: state.defaultStyleId,
          status: "DRAFT",
          facts: [],
          returnCount: 0,
          aiLabel: state.aiLabelEnabled,
          xhs: platform === "xhs" ? { tags: [topic.category], coverTitle: title } : void 0,
          createdAt: now(),
          updatedAt: now()
        };
        article.fingerprint = fingerprintArticle(article);
        set({
          articles: [article, ...state.articles],
          topics: state.topics.map((t) => t.id === topicId ? { ...t, status: "adopted" } : t),
          recordLogs: [
            makeLog("\u6587\u7AE0", `\u91C7\u7EB3\u9009\u9898\u5E76\u521B\u5EFA\u6587\u7AE0\uFF1A${title}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u521B\u5EFA\u6587\u7AE0\u8349\u7A3F\uFF0C\u8FDB\u5165\u5185\u5BB9\u521B\u4F5C", "success");
        return article;
      },
      ignoreTopic: (topicId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u64CD\u4F5C", "warn");
          return;
        }
        const topic = state.topics.find((t) => t.id === topicId);
        if (!topic) return;
        set({
          topics: state.topics.map((t) => t.id === topicId ? { ...t, status: "ignored" } : t),
          recordLogs: [
            makeLog("\u9009\u9898", `\u5FFD\u7565\u9009\u9898\uFF1A${topic.title}`, "\u5DF2\u5FFD\u7565", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u5FFD\u7565\u8BE5\u9009\u9898", "info");
      },
      resetTopicStatus: (topicId) => {
        const state = get();
        if (!canWrite(state.role)) return;
        set({ topics: state.topics.map((t) => t.id === topicId ? { ...t, status: "pending" } : t) });
      },
      deleteTopic: (topicId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5220\u9664", "warn");
          return;
        }
        const topic = state.topics.find((t) => t.id === topicId);
        if (!topic) return;
        set({
          topics: state.topics.filter((t) => t.id !== topicId),
          recycleBin: [
            { id: uid("rc"), deletedAt: now(), payload: makeLog("\u9009\u9898", `\u5220\u9664\u9009\u9898\uFF1A${topic.title}`, "\u5DF2\u5220\u9664", operatorOf(state.role)) },
            ...state.recycleBin
          ]
        });
        state.notify("\u9009\u9898\u5DF2\u5220\u9664", "success");
      },
      addTopicFromReference: (ref) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u521B\u5EFA\u9009\u9898", "warn");
          return null;
        }
        const topic = {
          id: uid("tp"),
          title: `\u4E8C\u521B\u53C2\u8003\uFF1A${ref.angleSuggest.slice(0, 26)}`,
          angle: ref.angleSuggest,
          score: ref.score,
          reasons: [
            `\u53C2\u8003\u7206\u6B3E\u5206 ${ref.score}\uFF0C\u6765\u81EA${ref.platform === "wechat" ? "\u516C\u4F17\u53F7" : "\u5C0F\u7EA2\u4E66"}\u6837\u672C`,
            ref.summary,
            `\u539F\u6570\u636E\u53EF\u4FE1\u5EA6\uFF1A${ref.credibility}\uFF08\u4EC5\u53C2\u8003\u89D2\u5EA6\u4E0E\u7ED3\u6784\uFF0C\u4E0D\u5F97\u7167\u642C\u539F\u6587\uFF09`
          ].map((r) => r.length > 60 ? `${r.slice(0, 60)}\u2026` : r),
          platformFit: [ref.platform, ref.platform === "wechat" ? "xhs" : "wechat"],
          status: "pending",
          date: today(),
          source: `\u53C2\u8003\u60C5\u62A5 \xB7 ${ref.platform === "wechat" ? "\u516C\u4F17\u53F7" : "\u5C0F\u7EA2\u4E66"}`,
          category: ref.tags[0] ?? "\u4E8C\u521B\u53C2\u8003"
        };
        set({
          topics: [topic, ...state.topics],
          recordLogs: [
            makeLog("\u9009\u9898", `\u4ECE\u53C2\u8003\u60C5\u62A5\u751F\u6210\u9009\u9898\uFF1A${topic.title}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u751F\u6210\u9009\u9898\u5E76\u5BFC\u5165\u9009\u9898\u6C60\uFF08\u5F85\u91C7\u7EB3\uFF09", "success");
        return topic;
      },
      /* ================= 文章 ================= */
      createArticle: (input) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u521B\u5EFA\u6587\u7AE0", "warn");
          return null;
        }
        const platform = input?.platform === "xhs" ? "xhs" : "wechat";
        const title = (input?.title ?? "\u672A\u547D\u540D\u6587\u7AE0").trim() || "\u672A\u547D\u540D\u6587\u7AE0";
        const article = {
          id: uid("ar"),
          title,
          platform,
          blocks: input?.blocks ?? [{ id: uid("bk"), type: "paragraph", text: "" }],
          styleId: input?.styleId ?? state.defaultStyleId,
          styleOverrides: void 0,
          status: "DRAFT",
          facts: input?.facts ?? [],
          returnCount: 0,
          aiLabel: input?.aiLabel ?? state.aiLabelEnabled,
          aiLabelText: void 0,
          xhs: platform === "xhs" ? { tags: [], coverTitle: title.slice(0, 12) } : input?.xhs,
          topicId: input?.topicId,
          compliance: void 0,
          shareToken: void 0,
          createdAt: now(),
          updatedAt: now()
        };
        article.fingerprint = fingerprintArticle(article);
        set({
          articles: [article, ...state.articles],
          recordLogs: [
            makeLog("\u6587\u7AE0", `\u521B\u5EFA\u6587\u7AE0\uFF1A${article.title}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        return article;
      },
      updateArticle: (id, patch) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u7F16\u8F91\u5DF2\u7981\u7528", "warn");
          return;
        }
        const safePatch = {
          title: patch.title,
          blocks: patch.blocks,
          platform: patch.platform,
          xhs: patch.xhs,
          aiLabel: patch.aiLabel,
          aiLabelText: patch.aiLabelText,
          styleId: patch.styleId,
          styleOverrides: patch.styleOverrides,
          topicId: patch.topicId
        };
        Object.keys(safePatch).forEach((key) => {
          if (safePatch[key] === void 0) {
            delete safePatch[key];
          }
        });
        commitArticleMutation(get, set, id, safePatch);
      },
      updateBlocks: (id, blocks) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u7F16\u8F91\u5DF2\u7981\u7528", "warn");
          return;
        }
        commitArticleMutation(get, set, id, { blocks });
      },
      deleteArticle: (id) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5220\u9664", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === id);
        if (!article) return;
        set({
          articles: state.articles.filter((a) => a.id !== id),
          recycleBin: [
            { id: uid("rc"), deletedAt: now(), payload: makeLog("\u6587\u7AE0", `\u5220\u9664\u6587\u7AE0\uFF1A${article.title}`, "\u5DF2\u5220\u9664", operatorOf(state.role)) },
            ...state.recycleBin
          ]
        });
        state.notify("\u6587\u7AE0\u5DF2\u5220\u9664\uFF08\u56DE\u6536\u7AD9\u53EF\u67E5\u770B\u6D41\u6C34\uFF09", "success");
      },
      setArticleStyle: (id, styleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5207\u6362\u98CE\u683C", "warn");
          return;
        }
        const exists = state.styles.some((s) => s.id === styleId);
        if (!exists) return;
        set({
          articles: state.articles.map((a) => a.id === id ? { ...a, styleId, updatedAt: now() } : a)
        });
      },
      updateXhs: (id, patch) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91", "warn");
          return;
        }
        const current = state.articles.find((a) => a.id === id);
        if (!current) return;
        const nextXhs = {
          tags: patch.tags ?? current.xhs?.tags ?? [],
          coverTitle: patch.coverTitle ?? current.xhs?.coverTitle ?? current.title
        };
        get().updateArticle(id, { xhs: nextXhs });
      },
      revertToDraft: (id) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u64CD\u4F5C", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === id);
        if (!article || article.status === "DRAFT") return;
        const counted = isReviewLocked(article.status);
        set({
          articles: state.articles.map(
            (a) => a.id === id ? {
              ...a,
              status: "DRAFT",
              compliance: void 0,
              fingerprint: void 0,
              returnCount: counted ? Math.min(MAX_RETURN, article.returnCount + 1) : article.returnCount,
              updatedAt: now()
            } : a
          ),
          publishRecords: cancelScheduled(state.publishRecords, id),
          toast: {
            id: uid("ts"),
            text: counted ? "\u5DF2\u8F6C\u4E3A\u8349\u7A3F\uFF0C\u5E76\u8BB0\u4E00\u6B21\u9000\u56DE\uFF08\u9700\u91CD\u65B0\u6838\u67E5\uFF09" : "\u5DF2\u8F6C\u4E3A\u8349\u7A3F\uFF08\u9700\u91CD\u65B0\u6838\u67E5\uFF09",
            kind: "warn"
          }
        });
      },
      /* ================= 事实核查 ================= */
      addFact: (articleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return;
        const nextIndex = article.facts.length + 1;
        const fact = {
          id: uid("ft"),
          claim: "",
          sourceName: "",
          sourceUrl: "",
          status: "unverified",
          anchor: `[src:${nextIndex}]`
        };
        commitArticleMutation(get, set, articleId, { facts: [...article.facts, fact] });
      },
      updateFact: (articleId, factId, patch) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return;
        const touchedClaim = patch.claim !== void 0 || patch.sourceName !== void 0 || patch.sourceUrl !== void 0;
        const nextFacts = article.facts.map((f) => {
          if (f.id !== factId) return f;
          const merged = { ...f, ...patch };
          if (touchedClaim && patch.status === void 0) merged.status = "unverified";
          return merged;
        });
        commitArticleMutation(get, set, articleId, { facts: nextFacts });
      },
      removeFact: (articleId, factId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return;
        commitArticleMutation(get, set, articleId, { facts: article.facts.filter((f) => f.id !== factId) });
      },
      runFactCheck: (articleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6267\u884C\u6838\u67E5", "warn");
          return { ok: false, message: "\u5F53\u524D\u89D2\u8272\u4E3A\u53EA\u8BFB" };
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return { ok: false, message: "\u6587\u7AE0\u4E0D\u5B58\u5728" };
        const status = factsReady(article);
        if (!status.ok) {
          if (article.status !== "DRAFT") {
            set({
              articles: state.articles.map(
                (a) => a.id === articleId ? { ...a, status: "DRAFT", compliance: void 0, updatedAt: now() } : a
              ),
              publishRecords: cancelScheduled(state.publishRecords, articleId)
            });
          }
          state.notify(`\u4E8B\u5B9E\u6838\u67E5\u672A\u901A\u8FC7\uFF1A${status.message}`, "error");
          return { ok: false, message: status.message };
        }
        const nextStatus = article.status === "DRAFT" || article.status === "REJECTED" ? "FACT_CHECKED" : article.status;
        set({
          articles: state.articles.map(
            (a) => a.id === articleId ? { ...a, status: nextStatus, updatedAt: now() } : a
          ),
          recordLogs: [
            makeLog("\u6838\u67E5", `\u4E8B\u5B9E\u6838\u67E5\u901A\u8FC7\uFF1A${status.verified} / ${status.total} \u8BBA\u65AD\u5DF2\u6838\u5B9E \u2014\u2014 ${article.title}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify(`\u4E8B\u5B9E\u6838\u67E5\u901A\u8FC7\uFF08${status.verified}/${status.total}\uFF09`, "success");
        return { ok: true, message: status.message };
      },
      /* ================= 合规 ================= */
      runCompliance: (articleId) => {
        const state = get();
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return null;
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6267\u884C\u9884\u68C0", "warn");
          return null;
        }
        const result = liveCompliance(article, state.complianceWords);
        let nextStatus = article.status;
        let nextReturnCount = article.returnCount;
        let cancelScheduledRecords = false;
        if (result.level === "block") {
          if (article.status !== "DRAFT") {
            nextStatus = "DRAFT";
            if (isReviewLocked(article.status)) {
              nextReturnCount = Math.min(MAX_RETURN, article.returnCount + 1);
            }
            cancelScheduledRecords = true;
          }
        } else if (article.status === "FACT_CHECKED" || article.status === "DRAFT") {
          if (factsReady(article).ok) nextStatus = "COMPLIANCE_PASSED";
        }
        set({
          articles: state.articles.map(
            (a) => a.id === articleId ? {
              ...a,
              // 说明：block 结果保留用于展示命中词；它不构成"通行缓存"，
              // 所有门禁（canBeReady / submitHumanReview / 排期 / 发布）都实时重算。
              compliance: result,
              fingerprint: result.level === "block" ? void 0 : a.fingerprint,
              status: nextStatus,
              returnCount: nextReturnCount,
              updatedAt: now()
            } : a
          ),
          publishRecords: cancelScheduledRecords ? cancelScheduled(state.publishRecords, articleId) : state.publishRecords,
          recordLogs: [
            makeLog(
              "\u5408\u89C4",
              result.level === "block" ? `\u5408\u89C4\u9884\u68C0\u963B\u65AD\uFF1A${article.title}\uFF08\u547D\u4E2D\u9AD8\u5371\u8BCD ${result.hits.filter((h) => h.level === "block").length} \u5904\uFF09` : result.level === "warn" ? `\u5408\u89C4\u9884\u68C0\u63D0\u793A\uFF1A${article.title}\uFF08\u547D\u4E2D ${result.hits.length} \u5904\u63D0\u793A\u8BCD\uFF09` : `\u5408\u89C4\u9884\u68C0\u901A\u8FC7\uFF1A${article.title}`,
              result.level === "block" ? "\u5DF2\u963B\u65AD" : "\u5DF2\u5B8C\u6210",
              result.level === "pass" ? "\u7CFB\u7EDF" : operatorOf(state.role)
            ),
            ...state.recordLogs
          ]
        });
        if (result.level === "block") {
          state.notify("\u5408\u89C4\u9884\u68C0\u672A\u901A\u8FC7\uFF1A\u547D\u4E2D\u9AD8\u5371\u8BCD\uFF0C\u5DF2\u786C\u963B\u65AD\u5E76\u56DE\u9000\u4E3A\u8349\u7A3F", "error");
        } else if (result.level === "warn") {
          state.notify(`\u5408\u89C4\u9884\u68C0\u6709 ${result.hits.length} \u5904\u63D0\u793A\uFF0C\u8BF7\u4EBA\u5DE5\u786E\u8BA4`, "warn");
        } else {
          state.notify("\u5408\u89C4\u9884\u68C0\u901A\u8FC7", "success");
        }
        return result;
      },
      /* ================= 状态机 ================= */
      submitHumanReview: (articleId) => {
        const state = get();
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return false;
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u63D0\u4EA4\u590D\u6838", "warn");
          return false;
        }
        if (!eligibleForReview(article.status)) {
          state.notify("\u5F53\u524D\u72B6\u6001\u4E0D\u53EF\u63D0\u4EA4\u4EBA\u5DE5\u590D\u6838\uFF08\u4EC5\u8349\u7A3F / \u4E8B\u5B9E\u5DF2\u6838 / \u5408\u89C4\u901A\u8FC7 / \u5DF2\u9000\u56DE\u53EF\u63D0\u4EA4\uFF09", "error");
          return false;
        }
        const facts = factsReady(article);
        if (!facts.ok) {
          state.notify(`\u65E0\u6CD5\u63D0\u4EA4\u4EBA\u5DE5\u590D\u6838\uFF1A${facts.message}`, "error");
          return false;
        }
        const compliance = liveCompliance(article, state.complianceWords);
        if (compliance.level === "block") {
          state.notify("\u65E0\u6CD5\u63D0\u4EA4\u4EBA\u5DE5\u590D\u6838\uFF1A\u5408\u89C4\u5B9E\u65F6\u590D\u68C0\u547D\u4E2D\u9AD8\u5371\u8BCD\uFF0C\u9700\u5148\u4FEE\u6539", "error");
          return false;
        }
        set({
          articles: state.articles.map(
            (a) => a.id === articleId ? { ...a, status: "HUMAN_REVIEWED", compliance, updatedAt: now() } : a
          ),
          recordLogs: [
            makeLog("\u590D\u6838", `\u63D0\u4EA4\u4EBA\u5DE5\u590D\u6838\uFF1A${article.title}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u63D0\u4EA4\u4EBA\u5DE5\u590D\u6838", "success");
        return true;
      },
      markReady: (articleId) => {
        const state = get();
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return false;
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u64CD\u4F5C", "warn");
          return false;
        }
        if (article.status !== "HUMAN_REVIEWED") {
          state.notify("\u9700\u5148\u5B8C\u6210\u4EBA\u5DE5\u590D\u6838\uFF0C\u624D\u80FD\u8BBE\u4E3A\u53EF\u53D1\u5E03", "error");
          return false;
        }
        const gate = canBeReady(article, state.complianceWords, state.platformRules);
        if (!gate.ok) {
          state.notify(`\u4E0D\u6EE1\u8DB3\u53EF\u53D1\u5E03\u6761\u4EF6\uFF1A${gate.reasons.join("\uFF1B")}`, "error");
          return false;
        }
        set({
          articles: state.articles.map(
            (a) => a.id === articleId ? {
              ...a,
              status: "READY",
              compliance: gate.compliance,
              fingerprint: fingerprintArticle(a),
              updatedAt: now()
            } : a
          ),
          recordLogs: [
            makeLog("\u590D\u6838", `\u8BBE\u4E3A\u53EF\u53D1\u5E03\uFF1A${article.title}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u8BBE\u4E3A\u53EF\u53D1\u5E03\uFF08READY\uFF09", "success");
        return true;
      },
      rejectArticle: (articleId) => {
        const state = get();
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return;
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u64CD\u4F5C", "warn");
          return;
        }
        if (article.status !== "HUMAN_REVIEWED" && article.status !== "READY") {
          state.notify("\u5F53\u524D\u72B6\u6001\u4E0D\u53EF\u9000\u56DE\u4FEE\u6539\uFF08\u4EC5\u5DF2\u4EBA\u5DE5\u590D\u6838 / \u53EF\u53D1\u5E03\u53EF\u9000\u56DE\uFF09", "error");
          return;
        }
        const nextCount = Math.min(MAX_RETURN, article.returnCount + 1);
        set({
          articles: state.articles.map(
            (a) => a.id === articleId ? { ...a, status: "REJECTED", returnCount: nextCount, updatedAt: now() } : a
          ),
          publishRecords: cancelScheduled(state.publishRecords, articleId),
          recordLogs: [
            makeLog("\u590D\u6838", `\u9000\u56DE\u4FEE\u6539\uFF1A${article.title}\uFF08\u7B2C ${nextCount} \u6B21\u9000\u56DE\uFF09`, "\u5F85\u5904\u7406", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify(
          nextCount >= MAX_RETURN_COUNT ? "\u5DF2\u7EC8\u6B62\uFF0C\u5EFA\u8BAE\u653E\u5F03\u8BE5\u9009\u9898\uFF08\u9000\u56DE\u5DF2\u8FBE 3 \u6B21\uFF09" : `\u5DF2\u9000\u56DE\u4FEE\u6539\uFF0C\u9000\u56DE\u8BA1\u6570 ${nextCount}`,
          "warn"
        );
      },
      schedulePublish: (articleId, at) => {
        const state = get();
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return false;
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6392\u671F", "warn");
          return false;
        }
        if (article.status !== "READY") {
          state.notify("\u4EC5\u300C\u53EF\u53D1\u5E03\u300D\u72B6\u6001\u7684\u6587\u7AE0\u53EF\u4EE5\u6392\u671F", "error");
          return false;
        }
        const gate = canBeReady(article, state.complianceWords, state.platformRules);
        if (!gate.ok) {
          state.notify(`\u65E0\u6CD5\u6392\u671F\uFF1A${gate.reasons.join("\uFF1B")}`, "error");
          return false;
        }
        if (!at) {
          state.notify("\u8BF7\u9009\u62E9\u6392\u671F\u65F6\u95F4", "error");
          return false;
        }
        const record = {
          id: uid("pb"),
          articleId: article.id,
          platform: article.platform,
          title: article.title,
          scheduledAt: at,
          status: "scheduled",
          exportType: article.platform === "wechat" ? "wechat-html" : "xhs-html"
        };
        set({
          articles: state.articles.map((a) => a.id === articleId ? { ...a, status: "SCHEDULED", updatedAt: now() } : a),
          publishRecords: [record, ...state.publishRecords],
          recordLogs: [
            makeLog("\u53D1\u5E03", `\u6392\u671F\u53D1\u5E03\uFF1A${article.title}\uFF08${at}\uFF09`, "\u5F85\u5904\u7406", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify(`\u5DF2\u6392\u671F\uFF1A${at}`, "success");
        return true;
      },
      markPublished: (articleId) => {
        const state = get();
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return false;
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u64CD\u4F5C", "warn");
          return false;
        }
        if (article.status !== "READY" && article.status !== "SCHEDULED") {
          state.notify("\u4EC5\u300C\u53EF\u53D1\u5E03 / \u5DF2\u6392\u671F\u300D\u7684\u6587\u7AE0\u53EF\u4EE5\u6807\u8BB0\u53D1\u5E03", "error");
          return false;
        }
        const gate = canBeReady(article, state.complianceWords, state.platformRules);
        if (!gate.ok) {
          state.notify(`\u65E0\u6CD5\u6807\u8BB0\u53D1\u5E03\uFF1A${gate.reasons.join("\uFF1B")}`, "error");
          return false;
        }
        const publishedAt = now();
        const existing = state.publishRecords.find((r) => r.articleId === articleId && r.status === "scheduled");
        const publishRecords = existing ? state.publishRecords.map(
          (r) => r.id === existing.id ? { ...r, status: "published", publishedAt } : r
        ) : [
          {
            id: uid("pb"),
            articleId: article.id,
            platform: article.platform,
            title: article.title,
            publishedAt,
            status: "published",
            exportType: article.platform === "wechat" ? "wechat-html" : "xhs-html"
          },
          ...state.publishRecords
        ];
        set({
          articles: state.articles.map((a) => a.id === articleId ? { ...a, status: "PUBLISHED", updatedAt: now() } : a),
          publishRecords,
          recordLogs: [
            makeLog(
              "\u53D1\u5E03",
              `${article.platform === "wechat" ? "\u516C\u4F17\u53F7" : "\u5C0F\u7EA2\u4E66"}\u53D1\u5E03\uFF1A${article.title}`,
              "\u5DF2\u5B8C\u6210",
              operatorOf(state.role)
            ),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u6807\u8BB0\u4E3A\u5DF2\u53D1\u5E03", "success");
        return true;
      },
      generateShare: (articleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u751F\u6210\u5206\u4EAB\u94FE\u63A5", "warn");
          return null;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return null;
        const token = article.shareToken ?? shareToken();
        set({
          articles: state.articles.map((a) => a.id === articleId ? { ...a, shareToken: token, updatedAt: now() } : a),
          recordLogs: [
            makeLog("\u7CFB\u7EDF", `\u751F\u6210\u53EA\u8BFB\u5206\u4EAB\u94FE\u63A5\uFF1A${article.title}`, "\u5DF2\u5B8C\u6210", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u751F\u6210\u53EA\u8BFB\u5206\u4EAB\u94FE\u63A5", "success");
        return token;
      },
      revokeShare: (articleId) => {
        const state = get();
        if (!canWrite(state.role)) return;
        set({
          articles: state.articles.map((a) => a.id === articleId ? { ...a, shareToken: void 0 } : a)
        });
        state.notify("\u5DF2\u64A4\u9500\u5206\u4EAB\u94FE\u63A5", "info");
      },
      /* ================= 数据 ================= */
      addMetric: (input) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5F55\u5165\u6570\u636E", "warn");
          return;
        }
        const record = {
          id: uid("mr"),
          articleId: input.articleId,
          title: input.title,
          platform: input.platform,
          date: input.date,
          fields: input.fields
        };
        set({
          metrics: [record, ...state.metrics],
          recordLogs: [
            makeLog(
              "\u6570\u636E",
              `\u5F55\u5165${input.platform === "wechat" ? "\u516C\u4F17\u53F7" : "\u5C0F\u7EA2\u4E66"}\u6570\u636E\uFF1A${input.title}\uFF08${input.date}\uFF09`,
              "\u5DF2\u5B8C\u6210",
              operatorOf(state.role)
            ),
            ...state.recordLogs
          ]
        });
        state.notify("\u6570\u636E\u5DF2\u5F55\u5165", "success");
      },
      /* ================= 记录流水 ================= */
      addLog: (type, title, status = "\u5DF2\u5B8C\u6210", operator) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5199\u5165\u64CD\u4F5C\u6D41\u6C34", "warn");
          return;
        }
        set({
          recordLogs: [makeLog(type, title, status, operator ?? operatorOf(state.role)), ...state.recordLogs]
        });
      },
      deleteLogs: (ids) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5220\u9664\u8BB0\u5F55", "warn");
          return;
        }
        const idSet = new Set(ids);
        const removed = state.recordLogs.filter((l) => idSet.has(l.id));
        if (removed.length === 0) return;
        const nextRecycle = removed.map((l) => ({ id: uid("rc"), deletedAt: now(), payload: l }));
        set({
          recordLogs: state.recordLogs.filter((l) => !idSet.has(l.id)),
          recycleBin: [...nextRecycle, ...state.recycleBin]
        });
        state.notify(`\u5DF2\u5220\u9664 ${removed.length} \u6761\u8BB0\u5F55\uFF0C\u53EF\u5728\u56DE\u6536\u7AD9\u6062\u590D`, "success");
      },
      cleanLogsOlderThan: (days) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6E05\u7406\u8BB0\u5F55", "warn");
          return;
        }
        const threshold = Date.now() - days * 864e5;
        const removed = state.recordLogs.filter((l) => parseTime(l.time) > 0 && parseTime(l.time) < threshold);
        if (removed.length === 0) {
          state.notify(`\u6CA1\u6709 ${days} \u5929\u524D\u7684\u8BB0\u5F55\u53EF\u6E05\u7406`, "info");
          return;
        }
        const idSet = new Set(removed.map((l) => l.id));
        set({
          recordLogs: state.recordLogs.filter((l) => !idSet.has(l.id)),
          recycleBin: [...removed.map((l) => ({ id: uid("rc"), deletedAt: now(), payload: l })), ...state.recycleBin]
        });
        state.notify(`\u5DF2\u6E05\u7406 ${removed.length} \u6761 ${days} \u5929\u524D\u7684\u8BB0\u5F55`, "success");
      },
      cleanIgnoredTopics: () => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6E05\u7406", "warn");
          return;
        }
        const ignored = state.topics.filter((t) => t.status === "ignored");
        if (ignored.length === 0) {
          state.notify("\u6CA1\u6709\u5DF2\u5FFD\u7565\u7684\u9009\u9898", "info");
          return;
        }
        set({
          topics: state.topics.filter((t) => t.status !== "ignored"),
          recycleBin: [
            ...ignored.map((t) => ({
              id: uid("rc"),
              deletedAt: now(),
              payload: makeLog("\u9009\u9898", `\u6E05\u7406\u5DF2\u5FFD\u7565\u9009\u9898\uFF1A${t.title}`, "\u5DF2\u5220\u9664", operatorOf(state.role))
            })),
            ...state.recycleBin
          ]
        });
        state.notify(`\u5DF2\u6E05\u7406 ${ignored.length} \u6761\u5DF2\u5FFD\u7565\u9009\u9898`, "success");
      },
      restoreFromRecycle: (ids) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6062\u590D", "warn");
          return;
        }
        const idSet = new Set(ids);
        const items = state.recycleBin.filter((r) => idSet.has(r.id));
        if (items.length === 0) return;
        set({
          recycleBin: state.recycleBin.filter((r) => !idSet.has(r.id)),
          recordLogs: [...items.map((i) => ({ ...i.payload, time: now() })), ...state.recordLogs]
        });
        state.notify(`\u5DF2\u6062\u590D ${items.length} \u6761\u8BB0\u5F55`, "success");
      },
      purgeFromRecycle: (ids) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5F7B\u5E95\u5220\u9664", "warn");
          return;
        }
        const idSet = new Set(ids);
        set({ recycleBin: state.recycleBin.filter((r) => !idSet.has(r.id)) });
        state.notify("\u5DF2\u5F7B\u5E95\u5220\u9664", "success");
      },
      emptyRecycle: () => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6E05\u7A7A\u56DE\u6536\u7AD9", "warn");
          return;
        }
        set({ recycleBin: [] });
        state.notify("\u56DE\u6536\u7AD9\u5DF2\u6E05\u7A7A", "success");
      },
      clearAllLogs: () => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6E05\u7A7A\u8BB0\u5F55", "warn");
          return;
        }
        set({ recordLogs: [] });
        state.notify("\u5168\u90E8\u8BB0\u5F55\u5DF2\u6E05\u7A7A", "success");
      },
      /* ================= 系统设置 ================= */
      setRole: (role) => {
        set({ role });
        get().notify(`\u5F53\u524D\u89D2\u8272\u5DF2\u5207\u6362\u4E3A\uFF1A${ROLE_LABEL[role]}`, "info");
      },
      addComplianceWord: (word, group, level) => {
        const state = get();
        if (!canAdmin(state.role)) {
          state.notify("\u4EC5\u300C\u7BA1\u7406\u5458\u300D\u53EF\u7EF4\u62A4\u5408\u89C4\u8BCD\u5E93", "warn");
          return false;
        }
        const trimmed = word.trim();
        if (!trimmed) {
          state.notify("\u8BCD\u6761\u4E0D\u80FD\u4E3A\u7A7A", "error");
          return false;
        }
        if (state.complianceWords.some((w) => w.word === trimmed && w.group === group)) {
          state.notify("\u8BE5\u5206\u7EC4\u4E0B\u5DF2\u5B58\u5728\u76F8\u540C\u8BCD\u6761", "warn");
          return false;
        }
        set({
          complianceWords: [{ word: trimmed, group, level }, ...state.complianceWords],
          // 词库变化 → 全量合规结论与指纹缓存失效（下次预检/出口复检都会实时重算）
          articles: resetArticleCaches(state.articles)
        });
        state.notify("\u8BCD\u6761\u5DF2\u6DFB\u52A0\uFF1B\u65E2\u6709\u6587\u7AE0\u7684\u5408\u89C4\u7ED3\u8BBA\u5DF2\u5931\u6548\uFF0C\u5C06\u5728\u4E0B\u4E00\u6B21\u9884\u68C0/\u53D1\u5E03\u51FA\u53E3\u5B9E\u65F6\u590D\u68C0", "success");
        return true;
      },
      removeComplianceWord: (word, group) => {
        const state = get();
        if (!canAdmin(state.role)) {
          state.notify("\u4EC5\u300C\u7BA1\u7406\u5458\u300D\u53EF\u7EF4\u62A4\u5408\u89C4\u8BCD\u5E93", "warn");
          return;
        }
        set({
          complianceWords: state.complianceWords.filter((w) => !(w.word === word && w.group === group)),
          articles: resetArticleCaches(state.articles)
        });
        state.notify("\u8BCD\u6761\u5DF2\u5220\u9664\uFF1B\u65E2\u6709\u6587\u7AE0\u7684\u5408\u89C4\u7ED3\u8BBA\u5DF2\u5931\u6548", "success");
      },
      updatePlatformRule: (key, value) => {
        const state = get();
        if (!canAdmin(state.role)) {
          state.notify("\u4EC5\u300C\u7BA1\u7406\u5458\u300D\u53EF\u4FEE\u6539\u5E73\u53F0\u89C4\u5219", "warn");
          return;
        }
        set({
          platformRules: state.platformRules.map((r) => r.key === key ? { ...r, value } : r)
        });
      },
      updatePlatformRuleVerify: (key, verifyStatus) => {
        const state = get();
        if (!canAdmin(state.role)) {
          state.notify("\u4EC5\u300C\u7BA1\u7406\u5458\u300D\u53EF\u4FEE\u6539\u6838\u5B9E\u72B6\u6001", "warn");
          return;
        }
        set({
          platformRules: state.platformRules.map((r) => r.key === key ? { ...r, verifyStatus } : r)
        });
      },
      setAiLabel: (enabled, template) => {
        const state = get();
        if (!canAdmin(state.role)) {
          state.notify("\u4EC5\u300C\u7BA1\u7406\u5458\u300D\u53EF\u4FEE\u6539 AI \u6807\u8BC6\u8BBE\u7F6E", "warn");
          return;
        }
        set({
          aiLabelEnabled: enabled === true,
          aiLabelTemplate: typeof template === "string" ? template : state.aiLabelTemplate
        });
      },
      setBrand: (patch) => {
        const state = get();
        if (!canAdmin(state.role)) {
          state.notify("\u4EC5\u300C\u7BA1\u7406\u5458\u300D\u53EF\u4FEE\u6539\u54C1\u724C VI", "warn");
          return;
        }
        set({ brand: { ...state.brand, ...patch } });
      },
      setDefaultStyle: (styleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u4FEE\u6539\u9ED8\u8BA4\u98CE\u683C", "warn");
          return;
        }
        if (!state.styles.some((s) => s.id === styleId)) return;
        set({ defaultStyleId: styleId });
        state.notify("\u5DF2\u8BBE\u4E3A\u9ED8\u8BA4\u6392\u7248\u98CE\u683C", "success");
      },
      addImage: (url, name) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6DFB\u52A0\u914D\u56FE", "warn");
          return false;
        }
        const trimmed = url.trim();
        if (!/^https?:\/\//i.test(trimmed)) {
          state.notify("\u8BF7\u8F93\u5165\u4EE5 http:// \u6216 https:// \u5F00\u5934\u7684\u56FE\u7247\u5730\u5740", "error");
          return false;
        }
        const asset = {
          id: uid("img"),
          url: trimmed,
          name: name?.trim() || `\u914D\u56FE ${state.images.length + 1}`,
          createdAt: now()
        };
        set({ images: [asset, ...state.images] });
        state.notify("\u914D\u56FE\u5DF2\u6DFB\u52A0", "success");
        return true;
      },
      removeImage: (id) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5220\u9664\u914D\u56FE", "warn");
          return;
        }
        set({ images: state.images.filter((i) => i.id !== id) });
        state.notify("\u914D\u56FE\u5DF2\u5220\u9664", "success");
      },
      exportAllData: () => {
        const s = get();
        const payload = {
          exportedAt: now(),
          schema: "wxops:v1",
          articles: s.articles,
          topics: s.topics,
          references: s.references,
          publishRecords: s.publishRecords,
          metrics: s.metrics,
          recordLogs: s.recordLogs,
          recycleBin: s.recycleBin,
          complianceWords: s.complianceWords,
          platformRules: s.platformRules,
          images: s.images,
          brand: s.brand,
          defaultStyleId: s.defaultStyleId,
          aiLabelEnabled: s.aiLabelEnabled,
          aiLabelTemplate: s.aiLabelTemplate
        };
        return JSON.stringify(payload, null, 2);
      },
      resetAllData: () => {
        const state = get();
        if (!canAdmin(state.role)) {
          state.notify("\u4EC5\u300C\u7BA1\u7406\u5458\u300D\u53EF\u6E05\u7A7A\u5168\u90E8\u6570\u636E", "warn");
          return;
        }
        const fresh = buildSeedData();
        set({
          articles: fresh.articles,
          topics: fresh.topics,
          references: fresh.references,
          publishRecords: fresh.publishRecords,
          metrics: fresh.metrics,
          recordLogs: fresh.recordLogs,
          recycleBin: [],
          complianceWords: fresh.complianceWords,
          platformRules: fresh.platformRules,
          images: fresh.images,
          brand: fresh.brand,
          defaultStyleId: fresh.defaultStyleId,
          aiLabelEnabled: fresh.aiLabelEnabled,
          aiLabelTemplate: fresh.aiLabelTemplate,
          topicRotation: fresh.topicRotation,
          toast: { id: uid("ts"), text: "\u5DF2\u91CD\u7F6E\u4E3A\u521D\u59CB\u79CD\u5B50\u6570\u636E", kind: "success" }
        });
      }
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => getStorageAdapter()),
      partialize: (state) => ({
        articles: state.articles,
        topics: state.topics,
        references: state.references,
        publishRecords: state.publishRecords,
        metrics: state.metrics,
        recordLogs: state.recordLogs,
        recycleBin: state.recycleBin,
        complianceWords: state.complianceWords,
        platformRules: state.platformRules,
        styles: state.styles,
        images: state.images,
        brand: state.brand,
        defaultStyleId: state.defaultStyleId,
        role: state.role,
        aiLabelEnabled: state.aiLabelEnabled,
        aiLabelTemplate: state.aiLabelTemplate,
        topicRotation: state.topicRotation
      })
    }
  )
);
function makeLog(type, title, status, operator) {
  return { id: uid("lg"), time: now(), type, title, status, operator };
}

// .qa/store_audit.ts
var out = [];
var say = (ok, name, detail = "") => {
  out.push(`${ok ? "PASS" : "FAIL"} | ${name}${detail ? ` | ${detail}` : ""}`);
};
var S = () => useAppStore.getState();
var art = (id) => useAppStore.getState().articles.find((a) => a.id === id);
var st = (id) => art(id).status;
var reset = () => {
  S().setRole("ADMIN");
  S().resetAllData();
  S().setRole("ADMIN");
};
var toastTxt = () => S().toast?.text ?? "";
var snap = () => JSON.stringify({
  a: S().articles,
  t: S().topics,
  r: S().publishRecords,
  l: S().recordLogs,
  w: S().complianceWords,
  im: S().images,
  pr: S().platformRules,
  b: S().brand,
  br: S().recycleBin,
  ai: S().aiLabelEnabled,
  tpl: S().aiLabelTemplate,
  ds: S().defaultStyleId,
  m: S().metrics,
  refs: S().references
});
{
  say(
    canWrite("ADMIN") && canWrite("EDITOR") && !canWrite("VIEWER"),
    "canWrite \u89D2\u8272\u77E9\u9635\uFF08ADMIN/EDITOR \u53EF\u5199\uFF0CVIEWER \u53EA\u8BFB\uFF09",
    `ADMIN=${canWrite("ADMIN")} EDITOR=${canWrite("EDITOR")} VIEWER=${canWrite("VIEWER")}`
  );
}
{
  reset();
  const before = snap();
  S().setRole("VIEWER");
  const monthly = art("ar_monthly_plan");
  const fid = monthly.facts[0]?.id ?? "x";
  S().updateArticle("ar_fund_vs_sec", { title: "VIEWER \u8D8A\u6743\u6807\u9898" });
  S().updateBlocks("ar_fund_vs_sec", [{ id: "bx", type: "paragraph", text: "\u8D8A\u6743" }]);
  S().deleteArticle("ar_fund_vs_sec");
  S().setArticleStyle("ar_fund_vs_sec", "business-classic");
  S().updateXhs("ar_fund_vs_sec", { tags: ["x"] });
  S().revertToDraft("ar_campus_first_year");
  S().addFact("ar_fund_vs_sec");
  S().updateFact("ar_monthly_plan", fid, { claim: "\u8D8A\u6743\u4FEE\u6539\u8BBA\u65AD" });
  S().removeFact("ar_monthly_plan", fid);
  S().runFactCheck("ar_fund_vs_sec");
  S().runCompliance("ar_monthly_plan");
  S().submitHumanReview("ar_campus_first_year");
  S().markReady("ar_campus_first_year");
  S().rejectArticle("ar_campus_first_year");
  S().schedulePublish("ar_monthly_plan", "2026-12-31 09:00");
  S().markPublished("ar_monthly_plan");
  S().generateShare("ar_campus_first_year");
  S().revokeShare("ar_campus_first_year");
  S().addMetric({ articleId: "ar_monthly_plan", title: "x", platform: "wechat", date: "2026-12-19", fields: { reads: 1 } });
  S().addLog("\u7CFB\u7EDF", "VIEWER \u8D8A\u6743\u6D41\u6C34");
  S().deleteLogs(["x"]);
  S().cleanLogsOlderThan(30);
  S().cleanIgnoredTopics();
  S().restoreFromRecycle(["x"]);
  S().purgeFromRecycle(["x"]);
  S().emptyRecycle();
  S().clearAllLogs();
  S().adoptTopic(art("ar_monthly_plan").topicId ?? "x");
  S().ignoreTopic(art("ar_monthly_plan").topicId ?? "x");
  S().deleteTopic(art("ar_monthly_plan").topicId ?? "x");
  S().addComplianceWord("\u8D8A\u6743\u8BCD", "\u6D4B\u8BD5", "block");
  S().removeComplianceWord("\u4FDD\u672C\u4FDD\u606F", "\u9AD8\u5371\u8BCD");
  S().setAiLabel(false);
  S().setBrand({ name: "\u8D8A\u6743\u54C1\u724C" });
  S().updatePlatformRule("x", "1");
  S().setDefaultStyle("business-classic");
  S().addImage("https://example.com/x.png");
  S().resetAllData();
  const after = snap();
  say(after === before, "VIEWER \u4E0B\u6240\u6709\u5199 action \u5747\u88AB\u5B88\u536B\u62E6\u622A\uFF08\u6587\u7AE0/\u8BCD\u5E93/\u8BBE\u7F6E/\u6D41\u6C34\u7B49\u96F6\u53D8\u5316\uFF09", `\u72B6\u6001\u4E00\u81F4=${after === before}`);
  S().setRole("ADMIN");
}
{
  reset();
  const target = art("ar_monthly_plan");
  const facts0 = target.facts.length;
  S().updateArticle(target.id, { status: "PUBLISHED", returnCount: 99, facts: [] });
  const after = art(target.id);
  say(
    after.status === "READY" && after.returnCount === 0 && after.facts.length === facts0,
    "updateArticle \u4E0D\u80FD\u6539 status/returnCount/facts\uFF08\u767D\u540D\u5355\u8FC7\u6EE4\uFF09",
    `status=${after.status} returnCount=${after.returnCount} facts=${after.facts.length}(\u539F ${facts0})`
  );
}
{
  const target = art("ar_monthly_plan");
  S().updateArticle(target.id, { title: "\u94F6\u884C\u4EBA\u7684\u6708\u5EA6\u5B66\u4E60\u8BA1\u5212\uFF08QA \u6539\u6807\u9898\uFF09" });
  const after = art(target.id);
  say(
    after.status === "DRAFT" && after.returnCount === 1 && after.compliance === void 0 && after.fingerprint === void 0,
    "READY \u6587\u7AE0 updateArticle \u6539\u6807\u9898 \u2192 DRAFT + returnCount1 + \u6E05 compliance/fingerprint",
    `status=${after.status} rc=${after.returnCount} compliance=${after.compliance} fingerprint=${after.fingerprint}`
  );
}
{
  reset();
  const a = S().createArticle({
    title: "QA-\u76F4\u63A5\u521B\u5EFA\u5DF2\u53D1\u5E03\u6587\u7AE0",
    platform: "wechat",
    status: "PUBLISHED",
    returnCount: 99,
    compliance: { level: "pass", hits: [] },
    fingerprint: "abc",
    shareToken: "evil-token"
  });
  say(
    a.status === "DRAFT" && a.returnCount === 0 && a.facts.length === 0 && a.compliance === void 0 && a.id.startsWith("ar_"),
    "createArticle \u767D\u540D\u5355\uFF1A\u65B0\u6587\u7AE0\u5FC5\u4E3A DRAFT / rc0 / 0 \u4E8B\u5B9E / \u65E0\u5408\u89C4\u7F13\u5B58",
    `status=${a.status} rc=${a.returnCount} facts=${a.facts.length} compliance=${a.compliance} id=${a.id}`
  );
}
{
  reset();
  const r1 = S().submitHumanReview("ar_branch_to_hq");
  const s1 = st("ar_branch_to_hq");
  const r2 = S().submitHumanReview("ar_afp_cfp");
  const s2 = st("ar_afp_cfp");
  say(
    r1 === false && s1 === "PUBLISHED" && r2 === false && s2 === "SCHEDULED",
    "submitHumanReview \u62D2\u7EDD PUBLISHED/SCHEDULED\uFF08\u72B6\u6001\u4E0D\u88AB\u7BE1\u6539\uFF09",
    `PUBLISHED \u8FD4\u56DE=${r1} \u72B6\u6001=${s1}\uFF1BSCHEDULED \u8FD4\u56DE=${r2} \u72B6\u6001=${s2}\uFF1Btoast=${toastTxt()}`
  );
}
{
  reset();
  const a = S().createArticle({ title: "QA-\u4E8B\u5B9E\u964D\u7EA7\u6D4B\u8BD5", platform: "wechat" });
  S().addFact(a.id);
  const fid = art(a.id).facts[0].id;
  const defaultStatus = art(a.id).facts[0].status;
  S().updateFact(a.id, fid, { claim: "\u8BBA\u65ADA", sourceName: "\u6765\u6E90A", sourceUrl: "https://example.com", status: "verified" });
  const sAfterVerify = art(a.id).facts[0].status;
  S().updateFact(a.id, fid, { claim: "\u8BBA\u65ADA-\u88AB\u4FEE\u6539" });
  const sAfterEdit = art(a.id).facts[0].status;
  S().updateFact(a.id, fid, { status: "verified" });
  const sAfterRecheck = art(a.id).facts[0].status;
  say(
    defaultStatus === "unverified" && sAfterVerify === "verified" && sAfterEdit === "unverified" && sAfterRecheck === "verified",
    "updateFact\uFF1A\u65B0\u589E\u9ED8\u8BA4 unverified\uFF1B\u6539 claim \u81EA\u52A8\u964D\u7EA7\uFF1B\u663E\u5F0F status \u53EF\u518D\u6838\u5B9E",
    `\u9ED8\u8BA4=${defaultStatus} \u663E\u5F0F\u6838\u5B9E=${sAfterVerify} \u6539claim\u540E=${sAfterEdit} \u518D\u6838\u5B9E=${sAfterRecheck}`
  );
}
{
  reset();
  const wordsHasSingleZui = S().complianceWords.some((w) => w.word === "\u6700");
  const a = S().createArticle({
    title: "QA-\u8BCD\u5E93\u5F52\u4E00\u5316\u6D4B\u8BD5",
    platform: "wechat",
    blocks: [
      { id: "b1", type: "paragraph", text: "\u672C\u4EA7\u54C1\u4FDD\u672C \u4FDD\u606F\uFF0C\u7A33\u8D5A\u4E0D\u8D54\u3002" },
      { id: "b2", type: "paragraph", text: "\u672C\u4EA7\u54C1\u4FDD \u672C \u4FDD \u606F\u3002" }
    ]
  });
  const r1 = S().runCompliance(a.id);
  const hits1 = (r1?.hits ?? []).map((h) => h.word);
  const hitBaoben = hits1.filter((w) => w === "\u4FDD\u672C\u4FDD\u606F").length >= 1 || hits1.includes("\u4FDD\u672C\u4FDD\u606F");
  const hitZhuan = hits1.includes("\u7A33\u8D5A\u4E0D\u8D54");
  S().updateBlocks(a.id, [{ id: "b3", type: "paragraph", text: "\u6700\u8FD1\u5F88\u591A\u540C\u5B66\u95EE\u8003\u8BC1\u987A\u5E8F\u600E\u4E48\u6392\uFF0C\u6700\u540E\u518D\u51B3\u5B9A\u662F\u5426\u62A5\u540D\u3002" }]);
  const r2 = S().runCompliance(a.id);
  const hits2 = (r2?.hits ?? []).map((h) => h.word);
  say(
    !wordsHasSingleZui && r1?.level === "block" && hitBaoben && hitZhuan && r2?.level !== "block" && hits2.length === 0,
    "\u8BCD\u5E93\u5F52\u4E00\u5316\uFF1A\u4FDD\u672C \u4FDD\u606F / \u4FDD \u672C \u4FDD \u606F \u547D\u4E2D block\uFF1B\u6700\u8FD1/\u6700\u540E 0 \u547D\u4E2D\uFF1B\u8BCD\u5E93\u65E0\u5355\u5B57\u300C\u6700\u300D",
    `\u5355\u5B57\u6700\u5B58\u5728=${wordsHasSingleZui}\uFF1B\u7A7A\u683C\u6587\u672C level=${r1?.level} hits=${JSON.stringify(hits1)}\uFF1B\u300C\u6700\u8FD1/\u6700\u540E\u300Dlevel=${r2?.level} hits=${JSON.stringify(hits2)}`
  );
}
{
  reset();
  S().runCompliance("ar_monthly_plan");
  const cachedBefore = art("ar_monthly_plan").compliance !== void 0;
  const adminDup = S().addComplianceWord("\u94F6\u884C", "\u6D4B\u8BD5\u7EC4", "block");
  const clearedAfterAdd = S().articles.every((a) => a.compliance === void 0 && a.fingerprint === void 0);
  S().removeComplianceWord("\u94F6\u884C", "\u6D4B\u8BD5\u7EC4");
  const clearedAfterRemove = S().articles.every((a) => a.compliance === void 0 && a.fingerprint === void 0);
  const first = S().complianceWords[0];
  const lenBefore = S().complianceWords.length;
  const dup = S().addComplianceWord(first.word, first.group, first.level);
  const wordsAfterDup = S().complianceWords.length;
  S().setRole("EDITOR");
  const nonAdmin = S().addComplianceWord("\u975E\u7BA1\u7406\u5458\u8BCD", "\u6D4B\u8BD5\u7EC4", "warn");
  const wordsAfterNonAdmin = S().complianceWords.length;
  S().setRole("ADMIN");
  say(
    cachedBefore && adminDup && clearedAfterAdd && clearedAfterRemove && dup === false && wordsAfterDup === lenBefore && nonAdmin === false && wordsAfterNonAdmin === lenBefore,
    "\u8BCD\u5E93\u589E\u5220\u4F7F\u5168\u7AD9 compliance/fingerprint \u5931\u6548\uFF1B\u91CD\u590D\u8BCD/EDITOR \u6DFB\u52A0\u88AB\u62D2",
    `\u52A0\u8BCD\u524D\u6709\u7F13\u5B58=${cachedBefore} add=${adminDup} \u52A0\u540E\u5168\u6E05=${clearedAfterAdd} \u5220\u540E\u5168\u6E05=${clearedAfterRemove} \u91CD\u590D\u8BCD=${dup} \u975E\u7BA1\u7406\u5458=${nonAdmin}`
  );
}
{
  reset();
  const a = S().createArticle({
    title: "QA-\u5168\u94FE\u8DEF\u95E8\u7981\u6D4B\u8BD5",
    platform: "wechat",
    blocks: [{ id: "b1", type: "paragraph", text: "\u8FD9\u662F\u4E00\u6BB5\u5408\u89C4\u7684\u6D4B\u8BD5\u6B63\u6587\u3002" }]
  });
  S().addFact(a.id);
  const fid = art(a.id).facts[0].id;
  S().updateFact(a.id, fid, { claim: "\u6D4B\u8BD5\u8BBA\u65AD", sourceName: "\u6743\u5A01\u6765\u6E90", sourceUrl: "https://example.com", status: "verified" });
  const rfc = S().runFactCheck(a.id);
  const s1 = st(a.id);
  S().runCompliance(a.id);
  const s2 = st(a.id);
  const sub = S().submitHumanReview(a.id);
  const s3 = st(a.id);
  const ready = S().markReady(a.id);
  const s4 = st(a.id);
  const sched = S().schedulePublish(a.id, "2026-12-31 09:00");
  const s5 = st(a.id);
  const pub = S().markPublished(a.id);
  const s6 = st(a.id);
  const records = S().publishRecords.filter((r) => r.articleId === a.id);
  const pubRec = records.filter((r) => r.status === "published").map((r) => r.platform);
  say(
    rfc.ok && s1 === "FACT_CHECKED" && s2 === "COMPLIANCE_PASSED" && sub && s3 === "HUMAN_REVIEWED" && ready && s4 === "READY" && sched && s5 === "SCHEDULED" && pub && s6 === "PUBLISHED" && pubRec.includes("wechat"),
    "\u6B63\u5E38\u5168\u94FE\u8DEF\u72B6\u6001\u673A\u5B8C\u6574\u8FC1\u79FB\u4E14\u65E0\u60AC\u6302\u8BB0\u5F55",
    `\u72B6\u6001\u94FE DRAFT\u2192${s1}\u2192${s2}\u2192${s3}\u2192${s4}\u2192${s5}\u2192${s6}\uFF1Brecords=${JSON.stringify(records.map((r) => r.status))}`
  );
  const rs = S().submitHumanReview(a.id);
  S().rejectArticle(a.id);
  say(rs === false && st(a.id) === "PUBLISHED", "\u5DF2\u53D1\u5E03\u6587\u7AE0\uFF1A\u63D0\u4EA4\u4EBA\u5DE5\u590D\u6838/\u9000\u56DE\u4FEE\u6539\u5747\u88AB\u62D2\u7EDD", `\u8FD4\u56DE=${rs} \u72B6\u6001=${st(a.id)} toast=${toastTxt()}`);
}
{
  reset();
  S().addComplianceWord("\u94F6\u884C", "\u6D4B\u8BD5\u7EC4", "block");
  const id = "ar_monthly_plan";
  const st0 = st(id);
  const sched = S().schedulePublish(id, "2026-12-31 09:00");
  const tSched = toastTxt();
  const pub = S().markPublished(id);
  const tPub = toastTxt();
  say(
    st0 === "READY" && sched === false && tSched.includes("\u547D\u4E2D\u9AD8\u5371\u8BCD") && pub === false && tPub.includes("\u547D\u4E2D\u9AD8\u5371\u8BCD") && st(id) === "READY",
    "READY \u6587\u7AE0\u5728\u8BCD\u5E93\u52A0\u300C\u94F6\u884C\u300D\u540E\uFF1A\u6392\u671F\u4E0E\u6807\u8BB0\u53D1\u5E03\u5747\u88AB\u5B9E\u65F6\u590D\u68C0\u62E6\u622A\uFF08\u4E0D\u8BFB\u7F13\u5B58\uFF09",
    `\u72B6\u6001=${st(id)} schedule=${sched} toast=${tSched}\uFF1Bpublish=${pub} toast=${tPub}`
  );
}
{
  reset();
  S().setAiLabel(false);
  const a = S().createArticle({ title: "QA-AI\u6807\u8BC6\u95E8\u7981\u6D4B\u8BD5", platform: "wechat" });
  const ai = art(a.id).aiLabel;
  S().addFact(a.id);
  const fid = art(a.id).facts[0].id;
  S().updateFact(a.id, fid, { claim: "\u8BBA\u65AD", sourceName: "\u6765\u6E90", sourceUrl: "https://example.com", status: "verified" });
  S().runFactCheck(a.id);
  S().runCompliance(a.id);
  const sub = S().submitHumanReview(a.id);
  const s1 = st(a.id);
  const ready = S().markReady(a.id);
  const tReady = toastTxt();
  say(
    ai === false && sub && s1 === "HUMAN_REVIEWED" && ready === false && tReady.includes("AI") && st(a.id) === "HUMAN_REVIEWED",
    "aiLabel=\u5173\u7684\u6587\u7AE0\uFF1A\u53EF\u63D0\u4EA4\u590D\u6838\u4F46 markReady \u88AB\u62D2\uFF08\u9700\u5F00\u542F AI \u8F85\u52A9\u751F\u6210\u6807\u8BC6\uFF09",
    `aiLabel=${ai} submit=${sub} \u72B6\u6001=${s1} markReady=${ready} toast=${tReady} \u7EC8\u6001=${st(a.id)}`
  );
  S().setAiLabel(true);
}
{
  reset();
  const a = S().createArticle({ title: "QA-\u96F6\u4E8B\u5B9E\u6D4B\u8BD5", platform: "wechat" });
  const sub = S().submitHumanReview(a.id);
  const t1 = toastTxt();
  const sched = S().schedulePublish(a.id, "2026-12-31 09:00");
  say(
    sub === false && t1.includes("\u5C1A\u672A\u6DFB\u52A0\u4E8B\u5B9E\u8BBA\u65AD") && st(a.id) === "DRAFT" && sched === false,
    "0 \u4E8B\u5B9E\u6587\u7AE0\uFF1A\u63D0\u4EA4\u4EBA\u5DE5\u590D\u6838\u4E0E\u6392\u671F\u5747\u88AB\u62D2\uFF08factsReady \u95E8\u7981\uFF09",
    `submit=${sub} toast=${t1} schedule=${sched} \u72B6\u6001=${st(a.id)}`
  );
}
{
  reset();
  const a = S().createArticle({ title: "QA-\u9000\u56DE\u6B21\u6570\u6D4B\u8BD5", platform: "wechat" });
  S().addFact(a.id);
  const fid = art(a.id).facts[0].id;
  S().updateFact(a.id, fid, { claim: "\u8BBA\u65AD", sourceName: "\u6765\u6E90", sourceUrl: "https://example.com", status: "verified" });
  S().runFactCheck(a.id);
  S().runCompliance(a.id);
  S().submitHumanReview(a.id);
  S().rejectArticle(a.id);
  const c1 = art(a.id).returnCount;
  const s1 = st(a.id);
  S().rejectArticle(a.id);
  const c1b = art(a.id).returnCount;
  const s1b = st(a.id);
  S().submitHumanReview(a.id);
  const s2 = st(a.id);
  S().rejectArticle(a.id);
  const c2 = art(a.id).returnCount;
  S().submitHumanReview(a.id);
  S().rejectArticle(a.id);
  const c3 = art(a.id).returnCount;
  const t3 = toastTxt();
  say(
    s1 === "REJECTED" && c1 === 1 && s1b === "REJECTED" && c1b === 1 && s2 === "HUMAN_REVIEWED" && c2 === 2 && c3 === 3 && t3.includes("\u5DF2\u7EC8\u6B62") && t3.includes("3 \u6B21"),
    "rejectArticle\uFF1AREJECTED \u8FDE\u70B9\u65E0\u6548\uFF1B\u91CD\u65B0\u63D0\u4EA4\u590D\u6838\u540E\u8BA1\u6570\u9012\u589E\uFF1B\u7B2C 3 \u6B21\u63D0\u793A\u5DF2\u7EC8\u6B62",
    `\u7B2C1\u6B21 rc=${c1} \u8FDE\u70B9\u540E rc=${c1b}\uFF1B\u7B2C2\u6B21=${c2}\uFF1B\u7B2C3\u6B21=${c3} toast=${t3}`
  );
}
{
  reset();
  const id = "ar_afp_cfp";
  const st0 = st(id);
  const rec0 = S().publishRecords.filter((r) => r.articleId === id && r.status === "scheduled").length;
  S().revertToDraft(id);
  const rec1 = S().publishRecords.filter((r) => r.articleId === id && r.status === "scheduled").length;
  say(
    st0 === "SCHEDULED" && st(id) === "DRAFT" && art(id).returnCount === 1 && rec0 === 1 && rec1 === 0,
    "revertToDraft\uFF1ASCHEDULED \u2192 DRAFT + rc1 + \u6392\u671F\u8BB0\u5F55\u4F5C\u5E9F",
    `\u72B6\u6001 ${st0}\u2192${st(id)} rc=${art(id).returnCount} \u6392\u671F\u8BB0\u5F55 ${rec0}\u2192${rec1}`
  );
}
{
  reset();
  S().setAiLabel(void 0);
  const a1 = S().aiLabelEnabled;
  S().setAiLabel("yes");
  const a2 = S().aiLabelEnabled;
  S().setAiLabel(true);
  const a3 = S().aiLabelEnabled;
  say(a1 === false && a2 === false && a3 === true, 'setAiLabel \u5E03\u5C14\u515C\u5E95\uFF08undefined/"yes" \u4E0D\u628A\u5F00\u5173\u5199\u574F\uFF09', `undefined\u2192${a1} "yes"\u2192${a2} true\u2192${a3}`);
}
var failed = out.filter((l) => l.startsWith("FAIL"));
console.log(out.join("\n"));
console.log(`
==== Round-2 \u767D\u76D2\u5BA1\u8BA1 ${out.length} \u9879\uFF0CFAIL\uFF08\u7F3A\u9677/\u5B88\u536B\u5931\u6548\uFF09${failed.length} \u9879 ====`);
/*! Bundled license information:

react/cjs/react.production.min.js:
  (**
   * @license React
   * react.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react/cjs/react.development.js:
  (**
   * @license React
   * react.development.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

use-sync-external-store/cjs/use-sync-external-store-shim.production.js:
  (**
   * @license React
   * use-sync-external-store-shim.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

use-sync-external-store/cjs/use-sync-external-store-shim.development.js:
  (**
   * @license React
   * use-sync-external-store-shim.development.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.production.js:
  (**
   * @license React
   * use-sync-external-store-shim/with-selector.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.development.js:
  (**
   * @license React
   * use-sync-external-store-shim/with-selector.development.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
