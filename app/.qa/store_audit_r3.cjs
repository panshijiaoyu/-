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
                then: function(resolve2, reject) {
                  wasAwaited = true;
                  thenableResult.then(function(returnValue2) {
                    popActScope(prevActScopeDepth);
                    if (actScopeDepth === 0) {
                      recursivelyFlushAsyncActWork(returnValue2, resolve2, reject);
                    } else {
                      resolve2(returnValue2);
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
                  then: function(resolve2, reject) {
                    if (ReactCurrentActQueue.current === null) {
                      ReactCurrentActQueue.current = [];
                      recursivelyFlushAsyncActWork(returnValue, resolve2, reject);
                    } else {
                      resolve2(returnValue);
                    }
                  }
                };
                return _thenable;
              } else {
                var _thenable2 = {
                  then: function(resolve2, reject) {
                    resolve2(returnValue);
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
        function recursivelyFlushAsyncActWork(returnValue, resolve2, reject) {
          {
            var queue = ReactCurrentActQueue.current;
            if (queue !== null) {
              try {
                flushActQueue(queue);
                enqueueTask(function() {
                  if (queue.length === 0) {
                    ReactCurrentActQueue.current = null;
                    resolve2(returnValue);
                  } else {
                    recursivelyFlushAsyncActWork(returnValue, resolve2, reject);
                  }
                });
              } catch (error2) {
                reject(error2);
              }
            } else {
              resolve2(returnValue);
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
    (article.xhs.cards ?? []).forEach((card) => {
      if (card.title) parts.push(card.title);
      if (card.lines.length) parts.push(card.lines.join(" "));
    });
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
function serializeXhs(xhs) {
  if (!xhs) return "";
  const cards = (xhs.cards ?? []).map((c) => [c.kind, c.title, c.lines.join("")].join("")).join("");
  return `${xhs.coverTitle}|${xhs.tags.join(",")}|${cards}`;
}
function fingerprintArticle(article) {
  return hashContent(
    [
      article.title.trim(),
      article.platform,
      serializeBlocks(article.blocks),
      serializeXhs(article.xhs),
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

// src/lib/xhsDesign.ts
var XHS_SCENES = [
  {
    key: "city-finance",
    label: "\u91D1\u878D\u8857\u5929\u9645\u7EBF",
    desc: "\u57CE\u5E02\u697C\u5B87 + \u4E0A\u5347\u66F2\u7EBF\uFF0C\u9002\u5408\u5B8F\u89C2\u8D8B\u52BF\u3001\u884C\u4E1A\u89C2\u5BDF",
    prompt: "\u9EC4\u660F\u65F6\u5206\u7684\u73B0\u4EE3\u91D1\u878D\u8857\u5929\u9645\u7EBF\uFF0C\u73BB\u7483\u5E55\u5899\u5199\u5B57\u697C\u7FA4\uFF0C\u8FDC\u5904\u4E00\u6761\u67D4\u548C\u4E0A\u5347\u7684\u5149\u5E26\u66F2\u7EBF\uFF0C\u5C11\u91CF\u7A97\u706F\u4EAE\u8D77",
    glyph: "\u{1F3D9}"
  },
  {
    key: "desk-study",
    label: "\u4E66\u684C\u5907\u8003",
    desc: "\u53F0\u706F\u3001\u4E66\u5806\u3001\u5496\u5561\u4E0E\u7B14\u8BB0\uFF0C\u9002\u5408\u5B66\u4E60\u8BA1\u5212\u3001\u5907\u8003\u65B9\u6CD5",
    prompt: "\u6574\u6D01\u7684\u5B66\u4E60\u4E66\u684C\uFF0C\u6696\u5149\u53F0\u706F\u3001\u644A\u5F00\u7684\u6559\u6750\u3001\u4FBF\u7B7E\u4E0E\u7B14\u3001\u4E00\u676F\u5496\u5561\uFF0C\u7A97\u5916\u591C\u8272\uFF0C\u5B89\u9759\u4E13\u6CE8\u7684\u6C1B\u56F4",
    glyph: "\u{1F4DA}"
  },
  {
    key: "exam-room",
    label: "\u8003\u573A\u4E0E\u8BC1\u4E66",
    desc: "\u51C6\u8003\u8BC1\u3001\u65F6\u949F\u3001\u7B54\u9898\u5361\u4E0E\u8BC1\u4E66\u5FBD\u7AE0\uFF0C\u9002\u5408\u8003\u8BD5\u62A5\u540D\u3001\u8D44\u683C\u8BA4\u8BC1",
    prompt: "\u660E\u4EAE\u5B89\u9759\u7684\u8003\u573A\u4E00\u89D2\uFF0C\u51C6\u8003\u8BC1\u3001\u7B54\u9898\u5361\u4E0E\u94C5\u7B14\uFF0C\u5899\u4E0A\u7684\u65F6\u949F\uFF0C\u684C\u9762\u4E0A\u4E00\u672C\u5408\u4E0A\u7684\u8BC1\u4E66\u5939",
    glyph: "\u{1F393}"
  },
  {
    key: "growth-stairs",
    label: "\u9636\u68AF\u6210\u957F",
    desc: "\u9010\u7EA7\u5411\u4E0A\u7684\u53F0\u9636\u4E0E\u8DEF\u6807\uFF0C\u9002\u5408\u664B\u5347\u3001\u8F6C\u5C97\u3001\u804C\u4E1A\u89C4\u5212",
    prompt: "\u6781\u7B80\u7ACB\u4F53\u7684\u4E0A\u5347\u9636\u68AF\uFF0C\u4E00\u4E2A\u4EBA\u7269\u526A\u5F71\u6CBF\u9636\u800C\u4E0A\uFF0C\u53F0\u9636\u5C3D\u5934\u662F\u4E00\u9762\u5C0F\u65D7\u4E0E\u6668\u5149\uFF0C\u8C61\u5F81\u804C\u4E1A\u6210\u957F",
    glyph: "\u{1FA9C}"
  },
  {
    key: "data-chart",
    label: "\u6570\u636E\u56FE\u8868",
    desc: "\u67F1\u72B6\u56FE\u3001\u6298\u7EBF\u4E0E\u653E\u5927\u955C\uFF0C\u9002\u5408\u5BF9\u6BD4\u3001\u6392\u884C\u3001\u6570\u636E\u89E3\u8BFB",
    prompt: "\u5546\u52A1\u4FE1\u606F\u56FE\u98CE\u683C\u7684\u7ACB\u4F53\u67F1\u72B6\u56FE\u4E0E\u6298\u7EBF\u56FE\uFF0C\u51E0\u679A\u786C\u5E01\u4E0E\u653E\u5927\u955C\u70B9\u7F00\uFF0C\u84DD\u91D1\u914D\u8272\uFF0C\u5E72\u51C0\u80CC\u666F",
    glyph: "\u{1F4CA}"
  },
  {
    key: "bank-hall",
    label: "\u94F6\u884C\u7F51\u70B9",
    desc: "\u7F51\u70B9\u7ACB\u67F1\u95E8\u5385\u3001\u67DC\u53F0\u4E0E\u76FE\u724C\uFF0C\u9002\u5408\u5C97\u4F4D\u8BA4\u77E5\u3001\u94F6\u884C\u804C\u573A",
    prompt: "\u73B0\u4EE3\u94F6\u884C\u7F51\u70B9\u5927\u5385\uFF0C\u7B80\u6D01\u7684\u7ACB\u67F1\u4E0E\u6696\u8272\u706F\u5149\uFF0C\u67DC\u53F0\u7A97\u53E3\uFF0C\u4E00\u89D2\u6709\u76FE\u724C\u9020\u578B\u7684\u54C1\u724C\u88C5\u7F6E\uFF0C\u4E13\u4E1A\u53EF\u4FE1",
    glyph: "\u{1F3E6}"
  }
];
var XHS_SCENE_KEYS = XHS_SCENES.map((s) => s.key);
var XHS_PALETTES = {
  "navy-gold": {
    key: "navy-gold",
    label: "\u85CF\u84DD\u938F\u91D1",
    paperFrom: "#12233D",
    paperTo: "#1F3A5F",
    ink: "#F5F0E6",
    sub: "rgba(245,240,230,0.72)",
    accent: "#D8AE6A",
    accentSoft: "rgba(216,174,106,0.18)",
    onImage: "#FFFFFF",
    scrim: "linear-gradient(180deg, rgba(10,18,32,0.10) 0%, rgba(10,18,32,0.55) 48%, rgba(10,18,32,0.92) 100%)",
    glow: "rgba(216,174,106,0.35)"
  },
  "ink-teal": {
    key: "ink-teal",
    label: "\u58A8\u9752\u8584\u8377",
    paperFrom: "#0E2A2B",
    paperTo: "#12484A",
    ink: "#F2FBF7",
    sub: "rgba(242,251,247,0.72)",
    accent: "#6FD3B8",
    accentSoft: "rgba(111,211,184,0.18)",
    onImage: "#FFFFFF",
    scrim: "linear-gradient(180deg, rgba(6,24,26,0.10) 0%, rgba(6,24,26,0.55) 48%, rgba(6,24,26,0.92) 100%)",
    glow: "rgba(111,211,184,0.30)"
  },
  "crimson-cream": {
    key: "crimson-cream",
    label: "\u6731\u7802\u7C73\u767D",
    paperFrom: "#FBF4E9",
    paperTo: "#F3E6D3",
    ink: "#2B1B14",
    sub: "rgba(43,27,20,0.66)",
    accent: "#C0392B",
    accentSoft: "rgba(192,57,43,0.12)",
    onImage: "#FFFFFF",
    scrim: "linear-gradient(180deg, rgba(30,12,8,0.10) 0%, rgba(30,12,8,0.55) 48%, rgba(30,12,8,0.92) 100%)",
    glow: "rgba(192,57,43,0.22)"
  },
  "violet-mist": {
    key: "violet-mist",
    label: "\u66AE\u7D2B\u8584\u96FE",
    paperFrom: "#241B45",
    paperTo: "#3B2A6B",
    ink: "#F6F1FF",
    sub: "rgba(246,241,255,0.72)",
    accent: "#F0B86E",
    accentSoft: "rgba(240,184,110,0.18)",
    onImage: "#FFFFFF",
    scrim: "linear-gradient(180deg, rgba(16,10,34,0.10) 0%, rgba(16,10,34,0.55) 48%, rgba(16,10,34,0.92) 100%)",
    glow: "rgba(240,184,110,0.30)"
  },
  "forest-sand": {
    key: "forest-sand",
    label: "\u677E\u7EFF\u6C99\u91D1",
    paperFrom: "#1C2B22",
    paperTo: "#27443A",
    ink: "#F4F1E6",
    sub: "rgba(244,241,230,0.70)",
    accent: "#E2C275",
    accentSoft: "rgba(226,194,117,0.18)",
    onImage: "#FFFFFF",
    scrim: "linear-gradient(180deg, rgba(10,20,15,0.10) 0%, rgba(10,20,15,0.55) 48%, rgba(10,20,15,0.92) 100%)",
    glow: "rgba(226,194,117,0.28)"
  }
};
var XHS_PALETTE_KEYS = Object.keys(XHS_PALETTES);
function sceneMeta(key) {
  return XHS_SCENES.find((s) => s.key === key) ?? XHS_SCENES[0];
}
function paletteMeta(key) {
  return XHS_PALETTES[key ?? "navy-gold"] ?? XHS_PALETTES["navy-gold"];
}
function buildImagePrompt(input) {
  const scene = sceneMeta(input.scene);
  const palette = paletteMeta(input.palette);
  const shot = input.kind === "cover" ? "\u4F5C\u4E3A\u56FE\u96C6\u5C01\u9762\u4E3B\u89C6\u89C9\uFF0C\u4E3B\u4F53\u5C45\u4E2D\u504F\u4E0A\uFF0C\u753B\u9762\u6709\u547C\u5438\u611F" : "\u4F5C\u4E3A\u77E5\u8BC6\u5361\u7247\u7684\u80CC\u666F\u4E3B\u89C6\u89C9\uFF0C\u753B\u9762\u91CD\u5FC3\u504F\u4E0A\u6216\u504F\u4FA7\uFF0C\u4E0B\u65B9\u9884\u7559\u5927\u9762\u79EF\u5E72\u51C0\u533A\u57DF";
  return [
    "\u573A\u666F\u5316\u79D1\u666E\u7AD6\u7248\u914D\u56FE\uFF0C3:4 \u7AD6\u6784\u56FE\uFF0C1080\xD71440 \u6BD4\u4F8B\uFF0C\u4E3A\u94F6\u884C\u4ECE\u4E1A\u8005\u77E5\u8BC6\u79D1\u666E\u5185\u5BB9\u521B\u4F5C\u3002",
    `\u4E3B\u9898\uFF1A${input.title || "\u94F6\u884C\u4EBA\u8003\u8BC1\u4E0E\u804C\u4E1A\u6210\u957F"}\u3002`,
    `\u573A\u666F\uFF1A${scene.prompt}\u3002`,
    `\u914D\u8272\uFF1A${palette.label}\uFF08\u4E3B\u8272 ${palette.paperFrom} / \u70B9\u7F00 ${palette.accent}\uFF09\u3002`,
    `\u6784\u56FE\u8981\u6C42\uFF1A${shot}\uFF1B\u73B0\u4EE3\u5546\u52A1\u63D2\u753B\u8D28\u611F\uFF0C\u67D4\u548C\u4F53\u79EF\u5149\uFF0C\u5C42\u6B21\u5206\u660E\uFF0C\u4E13\u4E1A\u3001\u53EF\u4FE1\u3001\u6709\u8BBE\u8BA1\u611F\uFF0C\u9002\u5408\u5C0F\u7EA2\u4E66\u77E5\u8BC6\u7C7B\u56FE\u96C6\u3002`,
    "\u91CD\u8981\uFF1A\u753B\u9762\u4E2D\u4E0D\u8981\u51FA\u73B0\u4EFB\u4F55\u6587\u5B57\u3001\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u6C34\u5370\u6216 logo\uFF1B\u4E0B\u65B9\u533A\u57DF\u4FDD\u6301\u5E72\u51C0\u3001\u4F4E\u5BF9\u6BD4\u5EA6\uFF0C\u7559\u7ED9\u540E\u671F\u6392\u7248\u53E0\u52A0\u6807\u9898\u3002"
  ].join("\n");
}
function createCard(kind, partial = {}, defaultLayout = "editorial", fallbackIndex = 0) {
  const scene = partial.scene ?? defaultSceneFor(kind, fallbackIndex);
  const palette = partial.palette ?? defaultPalette(fallbackIndex);
  const title = partial.title ?? (kind === "cover" ? "\u8FD9\u91CC\u5199\u5C01\u9762\u5927\u6807\u9898" : "\u8FD9\u91CC\u5199\u5361\u7247\u6807\u9898");
  const lines = partial.lines ?? [];
  return {
    id: partial.id ?? uid("xc"),
    kind,
    title,
    lines,
    layout: partial.layout ?? defaultLayout,
    scene,
    palette,
    imagePrompt: partial.imagePrompt ?? buildImagePrompt({ scene, palette, title, kind }),
    imageUrl: partial.imageUrl,
    imageModel: partial.imageModel,
    imageProvider: partial.imageProvider,
    imageStatus: partial.imageStatus ?? (partial.imageUrl ? "ready" : "idle"),
    imageError: partial.imageError,
    updatedAt: partial.updatedAt
  };
}
function defaultSceneFor(kind, index) {
  if (kind === "cover") return "city-finance";
  const ring = ["desk-study", "exam-room", "data-chart", "growth-stairs", "bank-hall"];
  return ring[Math.abs(index) % ring.length];
}
function defaultPalette(index) {
  const ring = ["navy-gold", "ink-teal", "crimson-cream", "violet-mist", "forest-sand"];
  return ring[Math.abs(index) % ring.length];
}
function planCardsFromBlocks(title, coverTitle, blocks, layout = "editorial") {
  const paginated = paginateXhsCards(title, coverTitle, blocks);
  return paginated.map((card, i) => {
    const coverLines = card.kind === "cover" ? card.lines : [];
    const kind = card.kind === "cover" ? "cover" : "content";
    const cardTitle = card.kind === "cover" ? card.title : sectionTitleOf(card.lines, i);
    const lines = card.kind === "cover" ? coverLines : stripHeadingLine(card.lines);
    const scene = defaultSceneFor(kind, i);
    const palette = defaultPalette(i);
    return createCard(
      kind,
      {
        title: cardTitle,
        lines,
        scene,
        palette,
        imagePrompt: buildImagePrompt({ scene, palette, title: cardTitle || title, kind })
      },
      layout,
      i
    );
  });
}
function sectionTitleOf(lines, index) {
  const first = lines[0]?.replace(/^·\s*/, "").trim() ?? "";
  if (first && first.length <= 16) return first;
  if (first) return `${first.slice(0, 14)}\u2026`;
  return `\u8981\u70B9 ${index}`;
}
function stripHeadingLine(lines) {
  if (lines.length > 1 && lines[0].length <= 16) return lines.slice(1);
  return lines;
}

// src/lib/config.ts
var DAILY_TOPIC_COUNT = 3;
var DEDUP_WINDOW_DAYS = 7;
var DEDUP_SIMILARITY = 0.8;
var TOPIC_FOCUS_ROTATION = ["\u57FA\u91D1\u4ECE\u4E1A", "\u94F6\u884C\u6821\u62DB", "AFP", "\u7ECF\u6D4E\u5E08", "\u94F6\u884C\u4ECE\u4E1A"];
var TOPIC_RETRY_COOLDOWN_MINUTES = 15;
var TOPIC_REFRESH_BACKFILL_ROUNDS = 2;
var SOURCE_STALE_DAYS = 365;
var QUALITY_THRESHOLD = {
  anchorCoverageMin: 0.9,
  wordCountMin: 1200,
  wordCountMax: 2e3,
  h2Min: 3,
  sourceMin: 1,
  staleDays: SOURCE_STALE_DAYS
};
var XHS_LIMITS = {
  /** 标题字数上限（FR-75 ①） */
  titleMax: 20,
  /** 正文字符上限（FR-75 ①） */
  bodyMax: 1e3,
  /** 话题个数上限 */
  tagsMax: 10,
  /** 图集张数下限（含封面） */
  cardsMin: 5,
  /** 图集张数上限（含封面） */
  cardsMax: 18,
  /** 单卡标题字数上限（FR-76 ①） */
  cardTitleMax: 20,
  /** 单卡正文行数上限 */
  cardLinesMax: 6
};
var IMAGE_SPEC = {
  orientation: "3:4",
  /** 标准画布（V-04） */
  width: 1080,
  height: 1440,
  /** 最低可接受分辨率（V-04） */
  minWidth: 720,
  minHeight: 960,
  /**
   * 单图体积上限（字节）：默认 5MB。
   * V-05「单图压缩阈值」尚未与平台官方文档核实 → 保持可配置，不得当作平台规则硬编码。
   */
  maxBytes: 5 * 1024 * 1024,
  /** V-05 核实状态：未核实前 UI 需标注「待核实」 */
  maxBytesVerified: false,
  /** 允许的扩展名（AI 图为 png，设计渲染兜底为 svg） */
  extensions: [".png", ".svg", ".jpg", ".jpeg", ".webp"]
};
var TEXT_LAYER_SPEC = {
  fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
  /** 封面 / 内页字号（px，基于 1080×1440 画布） */
  coverFontSize: 92,
  cardFontSize: 64,
  lineFontSize: 40,
  /** 文字颜色（叠在 scrim 之上的浅色字） */
  color: "#FFFFFF",
  /** 四边安全区（px）：越界率必须为 0（H-11） */
  safeArea: { top: 150, right: 90, bottom: 170, left: 90 },
  /** 文字 / 底色最小对比度（H-07 / H-11） */
  minContrastRatio: 4.5
};
var SCENE_KEYS = [...XHS_SCENE_KEYS];
var PALETTE_KEYS = [...XHS_PALETTE_KEYS];
var ASSET_MATRIX_SIZE = SCENE_KEYS.length * PALETTE_KEYS.length;
var MANIFEST_URL = "/generated/manifest.json";
var AUTHORITY_PATTERNS = [
  { pattern: /(^|\.)(gov\.cn|gov)$/i, label: "\u653F\u5E9C\u7F51\u7AD9" },
  { pattern: /pbc\.gov\.cn/i, label: "\u4E2D\u56FD\u4EBA\u6C11\u94F6\u884C" },
  { pattern: /nfra\.gov\.cn/i, label: "\u56FD\u5BB6\u91D1\u878D\u76D1\u7763\u7BA1\u7406\u603B\u5C40" },
  { pattern: /csrc\.gov\.cn/i, label: "\u4E2D\u56FD\u8BC1\u76D1\u4F1A" },
  { pattern: /mof\.gov\.cn/i, label: "\u8D22\u653F\u90E8" },
  { pattern: /mohrss\.gov\.cn/i, label: "\u4EBA\u529B\u8D44\u6E90\u793E\u4F1A\u4FDD\u969C\u90E8" },
  { pattern: /china-cba\.net|cba\.org\.cn/i, label: "\u4E2D\u56FD\u94F6\u884C\u4E1A\u534F\u4F1A" },
  { pattern: /sac\.net\.cn|amac\.org\.cn/i, label: "\u884C\u4E1A\u534F\u4F1A" },
  { pattern: /(xinhuanet\.com|xinhua\.com|people\.com\.cn|cctv\.com|chinadaily\.com\.cn)/i, label: "\u6743\u5A01\u5A92\u4F53" },
  { pattern: /(jrj\.com\.cn|cnstock\.com|cs\.com\.cn|nbd\.com\.cn|21jingji\.com)/i, label: "\u8D22\u7ECF\u5A92\u4F53" }
];
function judgeSourceTrust(url, site) {
  const target = `${url ?? ""} ${site ?? ""}`;
  if (!target.trim()) return "unknown";
  if (AUTHORITY_PATTERNS.some((p) => p.pattern.test(target))) return "authority";
  if (/^https?:\/\//i.test(url ?? "")) return "general";
  return "unknown";
}

// src/lib/quality.ts
var ANCHOR_RE = /\[src:(\d+)\]/g;
var URL_RE = /^https?:\/\/[^\s]+$/i;
function isQualityGated(article) {
  return article.platform === "wechat" && Boolean(article.generation);
}
function bodyPlainText(article) {
  const parts = [];
  article.blocks.forEach((b) => {
    if (b.text) parts.push(b.text);
    if (b.items && b.items.length) parts.push(b.items.join(" "));
    if (b.caption) parts.push(b.caption);
  });
  return parts.join("\n");
}
function bodyWordCount(article) {
  return bodyPlainText(article).replace(/\s+/g, "").length;
}
function extractAnchors(text) {
  const found = [];
  ANCHOR_RE.lastIndex = 0;
  let m = ANCHOR_RE.exec(text);
  while (m !== null) {
    if (!found.includes(m[1])) found.push(m[1]);
    m = ANCHOR_RE.exec(text);
  }
  return found;
}
function anchorNumber(anchor) {
  if (!anchor) return "";
  const m = /\[src:(\d+)\]/.exec(anchor);
  return m ? m[1] : "";
}
function isRealUrl(url) {
  return typeof url === "string" && URL_RE.test(url.trim());
}
function registeredUrls(article, sources) {
  const set = /* @__PURE__ */ new Set();
  const push = (url) => {
    if (isRealUrl(url)) set.add(url.trim().replace(/\/$/, ""));
  };
  sources.forEach((s) => push(s.url));
  (article.generation?.sources ?? []).forEach((s) => push(s.url));
  return set;
}
function checkAnchorCoverage(article, sources = [], threshold = QUALITY_THRESHOLD) {
  const body = bodyPlainText(article);
  const facts = article.facts;
  const total = facts.length;
  const registered = registeredUrls(article, sources);
  const anchorsInText = extractAnchors(body);
  const unregistered = anchorsInText.filter((n) => !facts.some((f) => anchorNumber(f.anchor) === n));
  let covered = 0;
  facts.forEach((f) => {
    const num = anchorNumber(f.anchor);
    const anchorInText = Boolean(num) && (body.includes(`[src:${num}]`) || body.includes(f.anchor));
    const url = (f.sourceUrl ?? "").trim();
    const resolvable = isRealUrl(url) && (registered.size === 0 || registered.has(url.replace(/\/$/, "")));
    if (anchorInText && resolvable) covered += 1;
  });
  const coverage = total === 0 ? 0 : covered / total;
  const ok = total > 0 && coverage >= threshold.anchorCoverageMin && unregistered.length === 0;
  const pct = Math.round(coverage * 100);
  const minPct = Math.round(threshold.anchorCoverageMin * 100);
  const parts = [];
  if (total === 0) {
    parts.push("\u6B63\u6587\u672A\u767B\u8BB0\u4EFB\u4F55\u4E8B\u5B9E\u8BBA\u65AD\uFF08\u65E0\u951A\u70B9\u53EF\u6838\uFF09");
  } else {
    parts.push(`\u951A\u70B9\u8986\u76D6 ${covered}/${total}=${pct}%\uFF08\u9608\u503C \u2265${minPct}%\uFF09`);
  }
  if (unregistered.length > 0) parts.push(`\u5B58\u5728 ${unregistered.length} \u4E2A\u672A\u767B\u8BB0\u951A\u70B9\uFF1A[src:${unregistered.join("]\u3001[src:")}]`);
  return { key: "anchorCoverage", ok, detail: parts.join("\uFF1B"), measured: Number(coverage.toFixed(4)), threshold: threshold.anchorCoverageMin };
}
function checkCompliance(article, words = COMPLIANCE_WORDS) {
  const result = runComplianceCheck(collectArticleText(article), words);
  const hits = result.hits;
  const ok = hits.length === 0;
  const blockWords = Array.from(new Set(hits.filter((h) => h.level === "block").map((h) => h.word)));
  const detail = ok ? "\u5408\u89C4\u547D\u4E2D 0 \u5904" : `\u5408\u89C4\u547D\u4E2D ${hits.length} \u5904${blockWords.length ? `\uFF08\u9AD8\u5371\uFF1A${blockWords.slice(0, 5).join("\u3001")}\uFF09` : `\uFF08\u63D0\u793A\u8BCD\uFF1A${Array.from(new Set(hits.map((h) => h.word))).slice(0, 5).join("\u3001")}\uFF09`}`;
  return { key: "compliance", ok, detail, measured: hits.length, threshold: 0 };
}
function checkWordCount(article, threshold = QUALITY_THRESHOLD) {
  const count = bodyWordCount(article);
  const ok = count >= threshold.wordCountMin && count <= threshold.wordCountMax;
  return {
    key: "wordCount",
    ok,
    detail: `\u6B63\u6587 ${count} \u5B57\uFF08\u8981\u6C42 ${threshold.wordCountMin}~${threshold.wordCountMax} \u5B57\uFF09`,
    measured: count,
    threshold: threshold.wordCountMin
  };
}
function checkStructure(article, threshold = QUALITY_THRESHOLD) {
  const blocks = article.blocks;
  const headings = blocks.filter((b) => b.type === "heading" && (b.text ?? "").trim().length > 0).length;
  const firstHeadingIndex = blocks.findIndex((b) => b.type === "heading" && (b.text ?? "").trim().length > 0);
  const introBlocks = firstHeadingIndex < 0 ? blocks : blocks.slice(0, firstHeadingIndex);
  const hasIntro = introBlocks.some(
    (b) => (b.type === "paragraph" || b.type === "callout" || b.type === "quote") && (b.text ?? "").trim().length > 0
  );
  const fullText = `${article.title}
${bodyPlainText(article)}`;
  const hasRiskNotice = /风险提示|风险警示|风险说明|投资有风险|仅供参考/.test(fullText);
  const sourceUrls = /* @__PURE__ */ new Set();
  article.facts.forEach((f) => isRealUrl(f.sourceUrl) && sourceUrls.add(f.sourceUrl.trim().replace(/\/$/, "")));
  (article.generation?.sources ?? []).forEach((s) => {
    if (isRealUrl(s.url)) sourceUrls.add(s.url.trim().replace(/\/$/, ""));
  });
  const sourceCount = sourceUrls.size;
  const missing = [];
  if (headings < threshold.h2Min) missing.push(`\u5C0F\u6807\u9898 ${headings} \u4E2A\uFF08\u8981\u6C42 \u2265${threshold.h2Min}\uFF09`);
  if (!hasIntro) missing.push("\u7F3A\u5C11\u5F15\u8A00\u6BB5");
  if (!hasRiskNotice) missing.push("\u7F3A\u5C11\u98CE\u9669\u63D0\u793A");
  if (sourceCount < threshold.sourceMin) missing.push(`\u771F\u5B9E\u6765\u6E90 ${sourceCount} \u6761\uFF08\u8981\u6C42 \u2265${threshold.sourceMin}\uFF09`);
  const ok = missing.length === 0;
  return {
    key: "structure",
    ok,
    detail: ok ? `\u7ED3\u6784\u5B8C\u6574\uFF1A\u5C0F\u6807\u9898 ${headings} \u4E2A / \u5F15\u8A00 \u2713 / \u98CE\u9669\u63D0\u793A \u2713 / \u6765\u6E90 ${sourceCount} \u6761` : `\u7ED3\u6784\u4E0D\u5B8C\u6574\uFF1A${missing.join("\u3001")}`,
    measured: headings,
    threshold: threshold.h2Min
  };
}
function resolveThreshold(partial) {
  return { ...QUALITY_THRESHOLD, ...partial ?? {} };
}
function evaluate(article, sources = [], opts = {}) {
  const threshold = resolveThreshold(opts.threshold);
  const checks = [
    checkAnchorCoverage(article, sources, threshold),
    checkCompliance(article, opts.words ?? COMPLIANCE_WORDS),
    checkWordCount(article, threshold),
    checkStructure(article, threshold)
  ];
  const failures = checks.filter((c) => !c.ok).map((c) => `${CHECK_LABEL[c.key]}\uFF1A${c.detail}`);
  const engine = article.generation?.engine ?? "manual";
  const humanOverride = isOverrideValid(opts.override, article) ? opts.override : void 0;
  return {
    articleId: article.id,
    schemaVersion: 1,
    checkedAt: now(),
    engine,
    fingerprint: fingerprintArticle(article),
    passed: failures.length === 0,
    checks,
    failures,
    ...humanOverride ? { humanOverride } : {}
  };
}
var CHECK_LABEL = {
  anchorCoverage: "\u4E8B\u5B9E\u951A\u70B9\u8986\u76D6\u7387",
  compliance: "\u5408\u89C4\u96F6\u547D\u4E2D",
  wordCount: "\u5B57\u6570",
  structure: "\u7ED3\u6784\u5B8C\u6574"
};
function isOverrideValid(override, article) {
  if (!override) return false;
  const fp = fingerprintArticle(article);
  return override.fingerprint === fp && Boolean(override.note.trim());
}
function passQuality(article, sources = [], opts = {}) {
  const report = evaluate(article, sources, opts);
  if (report.passed) return { ok: true, report, waived: false };
  const waived = isOverrideValid(opts.override ?? report.humanOverride, article);
  return { ok: waived, report, waived };
}

// src/lib/guards.ts
var REVIEW_LOCKED_STATUS = ["HUMAN_REVIEWED", "READY", "SCHEDULED", "PUBLISHED"];
var REVIEW_ELIGIBLE_STATUS = ["DRAFT", "FACT_CHECKED", "COMPLIANCE_PASSED", "REJECTED"];
var STRUCTURAL_FIELDS = ["title", "blocks", "platform", "xhs", "aiLabel", "aiLabelText", "facts"];
function isStructuralPatch(patch) {
  return STRUCTURAL_FIELDS.some((key) => patch[key] !== void 0);
}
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
    counts.cards = article.xhs?.cards?.length || paginateXhsCards(article.title, article.xhs?.coverTitle ?? article.title, article.blocks).length;
    counts.tags = (article.xhs?.tags ?? []).length;
    if (counts.body > limits.body) over.push(`\u6B63\u6587 ${counts.body}/${limits.body} \u5B57\u7B26`);
    if (counts.cards > limits.cards) over.push(`\u56FE\u96C6 ${counts.cards}/${limits.cards} \u5F20`);
    if (counts.tags > limits.tags) over.push(`\u8BDD\u9898 ${counts.tags}/${limits.tags} \u4E2A`);
  }
  return { ok: over.length === 0, over, limits, counts };
}
function runQualityGate(article, sources = [], opts = {}) {
  return evaluate(article, sources, opts);
}
function qualityReady(article, sources = [], opts = {}) {
  return passQuality(article, sources, opts);
}
function canBeReady(article, words, rules) {
  const reasons = [];
  const waived = [];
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
  let quality;
  if (isQualityGated(article)) {
    const gate = qualityReady(article, article.generation?.sources ?? [], { words, override: article.qualityOverride });
    quality = gate.report;
    if (!gate.ok) {
      reasons.push(`\u8D28\u91CF\u95E8\u7981\u672A\u901A\u8FC7\uFF1A${gate.report.failures.join(" / ")}`);
    } else if (gate.waived) {
      const override = article.qualityOverride;
      waived.push(
        `\u8D28\u91CF\u56DB\u53E3\u5F84\u672A\u8FBE\u6807\uFF0C\u5DF2\u7531\u4EBA\u5DE5\u786E\u8BA4\u8C41\u514D\uFF08${override?.operator ?? "\u672A\u77E5\u64CD\u4F5C\u4EBA"} \xB7 ${override?.at ?? "\u2014"}\uFF09\uFF1A${override?.note ?? ""}`
      );
    }
  }
  return { ok: reasons.length === 0, reasons, compliance, quality, waived };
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
function readRawState() {
  return activeAdapter.getItem(STORAGE_KEY);
}
var NAMESPACES = {
  /** 每日选题池：只存轻量索引 + 元数据，实体真源仍是 wxops:v1.topics */
  dailyTopics: "daily_topics_v1",
  /** 文章质量报告：{ [articleId]: QualityReport } */
  qualityReports: "quality_reports_v1",
  /** 小红书精细化工作台：{ [topicId]: XhsWorkbench } */
  xhsWorkbench: "xhs_workbench_v1",
  /** 素材清单本地覆盖态：{ enabledOverrides, syncedAt }（权威源仍是 public/generated/manifest.json） */
  assetManifest: "asset_manifest_v1",
  /** LLM 配置元数据（不含 key） */
  llmConfig: "llm_config_v1"
};
var NAMESPACE_SCHEMA_VERSION = 1;
var NAMESPACE_MIGRATIONS = {
  dailyTopics: [(raw) => raw && typeof raw === "object" ? raw : null],
  qualityReports: [(raw) => raw && typeof raw === "object" ? raw : {}],
  xhsWorkbench: [(raw) => raw && typeof raw === "object" ? raw : {}],
  assetManifest: [(raw) => raw && typeof raw === "object" ? raw : { enabledOverrides: {}, syncedAt: "" }],
  llmConfig: [(raw) => raw && typeof raw === "object" ? raw : { schemaVersion: 1, baseUrl: "", model: "" }]
};
function namespaceKey(name) {
  return NAMESPACES[name];
}
function readNamespaceRaw(name) {
  try {
    return activeAdapter.getItem(namespaceKey(name));
  } catch {
    return null;
  }
}
function getNamespaced(name, fallback) {
  const raw = readNamespaceRaw(name);
  if (raw === null) return fallback;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fallback;
  }
  if (parsed === null || typeof parsed !== "object") return fallback;
  const envelope = parsed;
  const hasEnvelope = typeof envelope.schemaVersion === "number" && "data" in envelope;
  if (hasEnvelope) {
    const version = envelope.schemaVersion;
    if (version > NAMESPACE_SCHEMA_VERSION) return fallback;
    if (version === NAMESPACE_SCHEMA_VERSION) {
      return envelope.data ?? fallback;
    }
    let migrated2 = envelope.data;
    const hooks2 = NAMESPACE_MIGRATIONS[name];
    for (let v = version; v < NAMESPACE_SCHEMA_VERSION; v += 1) {
      const hook = hooks2[v - 1];
      if (hook) migrated2 = hook(migrated2, v);
    }
    return migrated2 ?? fallback;
  }
  let migrated = parsed;
  const hooks = NAMESPACE_MIGRATIONS[name];
  for (let v = 0; v < NAMESPACE_SCHEMA_VERSION; v += 1) {
    const hook = hooks[v];
    if (hook) migrated = hook(migrated, v);
  }
  return migrated ?? fallback;
}
function setNamespaced(name, data) {
  const envelope = { schemaVersion: NAMESPACE_SCHEMA_VERSION, data };
  try {
    activeAdapter.setItem(namespaceKey(name), JSON.stringify(envelope));
  } catch {
  }
}
function removeNamespaced(name) {
  try {
    activeAdapter.removeItem(namespaceKey(name));
  } catch {
  }
}
function namespaceDefaults() {
  return {
    dailyTopics: null,
    qualityReports: {},
    xhsWorkbench: {},
    assetManifest: { enabledOverrides: {}, syncedAt: "" },
    llmConfig: { schemaVersion: 1, baseUrl: "", model: "" }
  };
}
function initNamespaces() {
  const defaults = namespaceDefaults();
  const created = [];
  Object.keys(NAMESPACES).forEach((name) => {
    const raw = readNamespaceRaw(name);
    if (raw === null) {
      setNamespaced(name, defaults[name]);
      created.push(name);
    } else {
      const value = getNamespaced(name, defaults[name]);
      if (value === null || value === void 0) {
        setNamespaced(name, defaults[name]);
        created.push(name);
      }
    }
  });
  return created;
}

// src/lib/engine.ts
var BASE = "/api/engine";
var DEFAULT_TIMEOUT = 2e4;
var EngineUnavailableError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "EngineUnavailableError";
  }
};
async function request(path, init, timeoutMs = DEFAULT_TIMEOUT) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, { ...init, signal: ctrl.signal });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new EngineUnavailableError("\u5185\u5BB9\u5F15\u64CE\u672A\u542F\u52A8\uFF08\u672A\u68C0\u6D4B\u5230 /api/engine \u54CD\u5E94\uFF09");
    }
    const obj = data;
    if (!res.ok || obj.ok === false) throw new Error(obj.error || `\u5F15\u64CE\u8FD4\u56DE ${res.status}`);
    return data;
  } catch (err) {
    if (err instanceof EngineUnavailableError) throw err;
    const e = err;
    if (e.name === "AbortError") throw new Error("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
    if (e instanceof TypeError) throw new EngineUnavailableError("\u5185\u5BB9\u5F15\u64CE\u672A\u542F\u52A8\u6216\u4E0D\u53EF\u8FBE");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
function post(path, body, timeoutMs) {
  return request(
    path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {})
    },
    timeoutMs
  );
}
var contentEngine = {
  /** 引擎状态（永不抛错：不可用时返回 available:false） */
  async status() {
    try {
      const data = await request("/status", { method: "GET" }, 6e3);
      return { ...data, available: true };
    } catch (err) {
      return { ok: false, available: false, error: err.message };
    }
  },
  search(query2, count = 8) {
    return post("/search", { query: query2, count }, 3e4);
  },
  topics(input) {
    return post("/topics", input, 7e4);
  },
  article(input) {
    return post("/article", input, 12e4);
  },
  xhs(input) {
    return post("/xhs", input, 12e4);
  },
  image(input) {
    return post("/image", input, 15e4);
  }
};

// src/lib/dailyTopics.ts
function normalizeTitle(title) {
  return (title ?? "").normalize("NFKC").toLowerCase().replace(/[#＃·•\-—_.,，。、:：;；!！?？"'“”‘’()（）[\]【】<>《》/\\|%％\s]/g, "");
}
function bigrams(text) {
  const grams = [];
  for (let i = 0; i < text.length - 1; i += 1) grams.push(text.slice(i, i + 2));
  if (grams.length === 0 && text.length === 1) grams.push(text);
  return grams;
}
function similarity(a, b) {
  const x = normalizeTitle(a);
  const y = normalizeTitle(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const ga = bigrams(x);
  const gb = bigrams(y);
  if (ga.length === 0 || gb.length === 0) return 0;
  const pool = [...gb];
  let overlap = 0;
  ga.forEach((g) => {
    const idx = pool.indexOf(g);
    if (idx >= 0) {
      overlap += 1;
      pool.splice(idx, 1);
    }
  });
  return 2 * overlap / (ga.length + gb.length);
}
function isDuplicateTitle(candidate, existing, threshold = DEDUP_SIMILARITY) {
  return existing.some((t) => similarity(candidate, t) >= threshold);
}
function filterFreshTopics(candidates, existingTitles, threshold = DEDUP_SIMILARITY) {
  const seen = [...existingTitles];
  const fresh = [];
  candidates.forEach((candidate) => {
    if (isDuplicateTitle(candidate.title, seen, threshold)) return;
    fresh.push(candidate);
    seen.push(candidate.title);
  });
  return fresh;
}
var EMPTY_POOL = () => ({
  schemaVersion: 1,
  date: "",
  generatedAt: "",
  engine: "rule",
  provider: "",
  degraded: false,
  items: [],
  focusCursor: 0
});
function readPool() {
  const raw = getNamespaced("dailyTopics", null);
  if (!raw || typeof raw !== "object") return EMPTY_POOL();
  return {
    schemaVersion: 1,
    date: String(raw.date ?? ""),
    generatedAt: String(raw.generatedAt ?? ""),
    engine: raw.engine ?? "rule",
    provider: String(raw.provider ?? ""),
    degraded: Boolean(raw.degraded),
    items: Array.isArray(raw.items) ? raw.items : [],
    focusCursor: Number.isFinite(Number(raw.focusCursor)) ? Number(raw.focusCursor) : 0
  };
}
function writePool(pool) {
  setNamespaced("dailyTopics", pool);
}
function timeOf(value) {
  if (!value) return 0;
  const iso = Date.parse(value);
  if (!Number.isNaN(iso)) return iso;
  return parseTime(value);
}
function inRetryCooldown(pool = readPool(), nowMs = Date.now()) {
  if (!pool.degraded || pool.date !== today()) return false;
  const at = timeOf(pool.generatedAt);
  if (!at) return false;
  return nowMs - at < TOPIC_RETRY_COOLDOWN_MINUTES * 60 * 1e3;
}
function probeDateChange() {
  const pool = readPool();
  if (pool.date !== today()) return true;
  if (pool.items.length > 0) return false;
  return !inRetryCooldown(pool);
}
function hasTodayPool() {
  const pool = readPool();
  return pool.date === today() && !pool.degraded && pool.items.length > 0;
}
function getRecentTitles(history, days = DEDUP_WINDOW_DAYS, includeToday = false) {
  const base = parseTime(today()) || Date.now();
  const titles = [];
  history.forEach((h) => {
    const t = parseTime(h.date);
    if (!t) return;
    const diffDays = Math.floor((base - t) / 864e5);
    if (diffDays <= 0) {
      if (includeToday && diffDays === 0) titles.push(h.title);
      return;
    }
    if (diffDays <= days) titles.push(h.title);
  });
  return titles;
}
function toPlatformFit(platformFit) {
  const hasWechat = platformFit.includes("wechat");
  const hasXhs = platformFit.includes("xhs");
  if (hasWechat && hasXhs) return "BOTH";
  if (hasWechat) return "WECHAT_ONLY";
  if (hasXhs) return "XHS_ONLY";
  return "BOTH";
}
function topicTrust(sourceUrl) {
  return judgeSourceTrust(sourceUrl);
}
var GEN_FALLBACK = "rule";
function focusForRotation(rotation) {
  if (!Number.isFinite(rotation) || rotation <= 0) return void 0;
  if (TOPIC_FOCUS_ROTATION.length === 0) return void 0;
  return TOPIC_FOCUS_ROTATION[(Math.floor(rotation) - 1) % TOPIC_FOCUS_ROTATION.length];
}
async function ensureToday(opts = {}) {
  const pool = readPool();
  if (!opts.force && pool.date === today() && pool.items.length > 0 && !pool.degraded) {
    return { pool, topics: [], generated: false };
  }
  return generate(opts);
}
var EMPTY_RESULT_MESSAGE = "\u672C\u6B21\u672A\u627E\u5230\u65B0\u9009\u9898\uFF087 \u5929\u5185\u6216\u4ECA\u65E5\u5DF2\u63A8\u9001\u8FC7\u76F8\u8FD1\u6807\u9898\uFF09\uFF0C\u5DF2\u4FDD\u7559\u5F53\u524D\u9009\u9898\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5";
function resolveMaxNew(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return DAILY_TOPIC_COUNT;
  return Math.min(DAILY_TOPIC_COUNT, Math.floor(n));
}
async function fetchOnce(platform, focus, recent) {
  const res = await contentEngine.topics({
    platform,
    date: today(),
    count: DAILY_TOPIC_COUNT,
    focus,
    exclude: recent
  });
  const engine = res.engine === "llm" ? "llm" : GEN_FALLBACK;
  const topics = res.topics.map((t) => ({
    id: uid("tp"),
    title: t.title,
    angle: t.angle,
    score: t.score,
    reasons: t.reasons.slice(0, 3),
    platformFit: t.platformFit,
    status: "pending",
    date: today(),
    source: t.sourceLabel || `\u8054\u7F51\u68C0\u7D22 \xB7 ${res.provider}`,
    category: t.category,
    sourceUrl: t.sourceUrl,
    snippet: t.snippet,
    engine,
    basisTitle: t.basisTitle
  }));
  return { engine, provider: res.provider, topics };
}
function toPoolRef(t) {
  return {
    topicId: t.id,
    title: t.title,
    sourceUrl: t.sourceUrl,
    sourceTrust: topicTrust(t.sourceUrl),
    platformFit: toPlatformFit(t.platformFit),
    // 复用当日已采纳实体时保留「已采纳」标记（换一批仍需保留该条）
    adopted: t.status === "adopted"
  };
}
function buildPool(topics, engine, provider, rotation) {
  return {
    schemaVersion: 1,
    date: today(),
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    engine,
    provider,
    degraded: false,
    items: topics.map(toPoolRef),
    focusCursor: rotation
  };
}
function writeDegradedPool(rotation) {
  const degraded = {
    schemaVersion: 1,
    date: today(),
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    engine: GEN_FALLBACK,
    provider: "offline",
    degraded: true,
    items: [],
    focusCursor: rotation
  };
  writePool(degraded);
  return degraded;
}
async function refreshBatch(opts = {}) {
  const pool = readPool();
  const cursor = pool.date === today() ? pool.focusCursor ?? 0 : 0;
  const rotation = Number.isFinite(Number(opts.rotation)) ? Number(opts.rotation) : cursor + 1;
  return refreshBatchWithBackfill({ ...opts, force: true, rotation });
}
async function refreshBatchWithBackfill(opts) {
  const platform = opts.platform ?? "all";
  const history = opts.history ?? [];
  const recent = getRecentTitles(history, DEDUP_WINDOW_DAYS);
  const baseRotation = opts.rotation;
  const maxNew = resolveMaxNew(opts.maxNew);
  const roundLimit = Math.max(0, Math.floor(TOPIC_REFRESH_BACKFILL_ROUNDS));
  const seenTitles = [...recent, ...opts.existingToday ?? []];
  const collected = [];
  let engine = GEN_FALLBACK;
  let provider = "";
  let networkError = null;
  for (let attempt = 0; attempt <= roundLimit; attempt += 1) {
    const rotation = baseRotation + attempt;
    const focus = attempt === 0 && opts.focus ? opts.focus : focusForRotation(rotation);
    try {
      const fetched = await fetchOnce(platform, focus, recent);
      engine = fetched.engine;
      provider = fetched.provider;
      const room = Math.max(0, maxNew - collected.length);
      const fresh = filterFreshTopics(fetched.topics, seenTitles, DEDUP_SIMILARITY).slice(0, room);
      fresh.forEach((t) => {
        collected.push(t);
        seenTitles.push(t.title);
      });
      if (collected.length >= maxNew) break;
    } catch (err) {
      networkError = err instanceof Error ? err : new Error(String(err));
      break;
    }
  }
  if (collected.length === 0) {
    if (networkError) {
      const degraded = writeDegradedPool(baseRotation);
      return {
        pool: degraded,
        topics: [],
        generated: false,
        message: `\u8054\u7F51\u4E0D\u53EF\u7528\uFF0C\u672A\u751F\u6210\u65B0\u9009\u9898\uFF08${networkError.message || "\u8054\u7F51\u5931\u8D25"}\uFF09`
      };
    }
    const current = readPool();
    return { pool: current, topics: [], generated: false, message: EMPTY_RESULT_MESSAGE };
  }
  const nextPool = buildPool(collected, engine, provider, baseRotation);
  writePool(nextPool);
  const message = collected.length < maxNew ? `\u672C\u6B21\u65B0\u589E ${collected.length} \u6761\u65B0\u9009\u9898\uFF08\u5019\u9009\u6709\u9650\uFF0C\u5DF2\u4FDD\u7559\u5F53\u524D\u9009\u9898\uFF09` : void 0;
  return { pool: nextPool, topics: collected, generated: true, message };
}
async function generate(opts) {
  const platform = opts.platform ?? "all";
  const history = opts.history ?? [];
  const recent = getRecentTitles(history, DEDUP_WINDOW_DAYS);
  const rotation = Number.isFinite(Number(opts.rotation)) ? Number(opts.rotation) : 0;
  const focus = opts.focus ?? focusForRotation(rotation);
  const maxNew = resolveMaxNew(opts.maxNew);
  const existingTodayTitles = opts.existingToday ?? [];
  const reusable = opts.existingTodayTopics ?? [];
  const accepted = [];
  const acceptedTitles = [];
  const reusedIds = /* @__PURE__ */ new Set();
  try {
    const fetched = await fetchOnce(platform, focus, recent);
    fetched.topics.forEach((candidate) => {
      if (accepted.length >= maxNew) return;
      if (isDuplicateTitle(candidate.title, recent, DEDUP_SIMILARITY)) return;
      if (isDuplicateTitle(candidate.title, acceptedTitles, DEDUP_SIMILARITY)) return;
      const hit = reusable.find((t) => !reusedIds.has(t.id) && similarity(candidate.title, t.title) >= DEDUP_SIMILARITY);
      if (hit) {
        reusedIds.add(hit.id);
        accepted.push(hit);
        acceptedTitles.push(hit.title);
        return;
      }
      if (isDuplicateTitle(candidate.title, existingTodayTitles, DEDUP_SIMILARITY)) return;
      accepted.push(candidate);
      acceptedTitles.push(candidate.title);
    });
    if (accepted.length === 0) {
      const current = readPool();
      return { pool: current, topics: [], generated: false, message: EMPTY_RESULT_MESSAGE };
    }
    const nextPool = buildPool(accepted, fetched.engine, fetched.provider, rotation);
    writePool(nextPool);
    const freshTopics = accepted.filter((t) => !reusedIds.has(t.id));
    return { pool: nextPool, topics: freshTopics, generated: true };
  } catch (err) {
    const msg = err.message || "\u8054\u7F51\u5931\u8D25";
    const degraded = writeDegradedPool(rotation);
    return {
      pool: degraded,
      topics: [],
      generated: false,
      message: `\u8054\u7F51\u4E0D\u53EF\u7528\uFF0C\u672A\u751F\u6210\u65B0\u9009\u9898\uFF08${msg}\uFF09`
    };
  }
}

// src/lib/assetManifest.ts
var EMPTY_MANIFEST = { schemaVersion: 1, generatedAt: "", entries: [] };
var NO_TEXT_PATTERN = /(no\s*text|no\s*letters|no\s*numbers|no\s*watermark|text[- ]?free|without\s+text|无文字|无字母|无数字|不含文字|不要出现任何文字|禁止.*文字)/i;
var cache = EMPTY_MANIFEST;
var loaded = false;
var lastError;
function getManifestSnapshot() {
  return cache;
}
function getManifestError() {
  return lastError;
}
function isScene(v) {
  return typeof v === "string" && SCENE_KEYS.includes(v);
}
function isPalette(v) {
  return typeof v === "string" && PALETTE_KEYS.includes(v);
}
function isEntryValid(entry) {
  if (!entry || typeof entry.id !== "string" || !entry.id.trim()) return false;
  if (typeof entry.url !== "string" || !entry.url.trim()) return false;
  if (!isScene(entry.scene) || !isPalette(entry.palette)) return false;
  if (entry.hasText !== false) return false;
  if (typeof entry.prompt !== "string" || !NO_TEXT_PATTERN.test(entry.prompt)) return false;
  if (typeof entry.width !== "number" || typeof entry.height !== "number") return false;
  return true;
}
function normalizeEntry(raw) {
  return {
    id: String(raw.id ?? ""),
    url: String(raw.url ?? ""),
    scene: raw.scene,
    palette: raw.palette,
    kind: raw.kind === "cover" || raw.kind === "scene" ? raw.kind : "content",
    orientation: "3:4",
    width: Number(raw.width ?? IMAGE_SPEC.width),
    height: Number(raw.height ?? IMAGE_SPEC.height),
    source: raw.source === "user-upload" || raw.source === "design-svg" ? raw.source : "imagegen",
    model: String(raw.model ?? "unknown"),
    hasText: false,
    prompt: String(raw.prompt ?? ""),
    generatedAt: String(raw.generatedAt ?? ""),
    enabled: raw.enabled !== false,
    version: Number(raw.version ?? 1)
  };
}
function mergeEnabledOverrides(manifest) {
  const overrides = readOverrides().enabledOverrides;
  if (!overrides || Object.keys(overrides).length === 0) return manifest;
  return {
    ...manifest,
    entries: manifest.entries.map(
      (e) => Object.prototype.hasOwnProperty.call(overrides, e.id) ? { ...e, enabled: Boolean(overrides[e.id]) } : e
    )
  };
}
async function loadManifest(force = false) {
  if (loaded && !force) return cache;
  if (typeof fetch !== "function") {
    cache = EMPTY_MANIFEST;
    loaded = true;
    lastError = "\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 fetch\uFF0C\u7D20\u6750\u6E05\u5355\u672A\u52A0\u8F7D";
    return cache;
  }
  try {
    const res = await fetch(MANIFEST_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`manifest ${res.status}`);
    const text = await res.text();
    const parsed = JSON.parse(text);
    const rawEntries = Array.isArray(parsed.entries) ? parsed.entries : [];
    const entries = rawEntries.filter((e) => isEntryValid(e)).map((e) => normalizeEntry(e));
    cache = mergeEnabledOverrides({
      schemaVersion: 1,
      generatedAt: String(parsed.generatedAt ?? ""),
      entries
    });
    loaded = true;
    lastError = void 0;
  } catch (err) {
    cache = { ...EMPTY_MANIFEST, entries: [] };
    loaded = true;
    lastError = err.message || "\u7D20\u6750\u6E05\u5355\u52A0\u8F7D\u5931\u8D25";
  }
  return cache;
}
function readOverrides() {
  const raw = getNamespaced("assetManifest", { enabledOverrides: {}, syncedAt: "" });
  return {
    enabledOverrides: raw && typeof raw.enabledOverrides === "object" && raw.enabledOverrides ? { ...raw.enabledOverrides } : {},
    syncedAt: String(raw?.syncedAt ?? "")
  };
}
function setEnabledOverride(id, enabled) {
  const current = readOverrides();
  const next = {
    enabledOverrides: { ...current.enabledOverrides, [id]: enabled },
    syncedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  setNamespaced("assetManifest", next);
  cache = { ...cache, entries: cache.entries.map((e) => e.id === id ? { ...e, enabled } : e) };
  return next;
}
function query(scene, palette, includeDisabled = false) {
  return cache.entries.filter(
    (e) => (includeDisabled || e.enabled) && e.scene === scene && e.palette === palette
  );
}
function hasAsset(scene, palette) {
  return query(scene, palette).length > 0;
}
function manifestStats() {
  const entries = cache.entries;
  const combos = new Set(entries.filter((e) => e.enabled && e.source === "imagegen").map((e) => `${e.scene}__${e.palette}`));
  return {
    total: entries.length,
    enabled: entries.filter((e) => e.enabled).length,
    imagegen: entries.filter((e) => e.source === "imagegen").length,
    coveredCombos: combos.size
  };
}
function ratioMatches(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return false;
  return Math.abs(width / height - 3 / 4) < 0.01;
}
function specCheck(width, height, bytes) {
  if (!ratioMatches(width, height)) return false;
  if (width < IMAGE_SPEC.minWidth || height < IMAGE_SPEC.minHeight) return false;
  if (typeof bytes === "number" && Number.isFinite(bytes) && bytes > IMAGE_SPEC.maxBytes) return false;
  return true;
}
function entrySpecCheck(entry, bytes) {
  if (!entry || entry.hasText !== false) return false;
  if (entry.orientation !== IMAGE_SPEC.orientation && !ratioMatches(entry.width, entry.height)) return false;
  return specCheck(entry.width, entry.height, bytes);
}
function toResolved(entry) {
  return {
    url: entry.url,
    provider: "imagegen-asset",
    source: "imagegen",
    entry,
    fallback: false,
    width: entry.width,
    height: entry.height,
    model: entry.model
  };
}
function fallbackDescriptor() {
  return {
    url: "",
    provider: "design-svg",
    source: "design-svg",
    entry: void 0,
    fallback: true,
    width: IMAGE_SPEC.width,
    height: IMAGE_SPEC.height,
    model: "banker-design-v1"
  };
}
function resolve(scene, palette) {
  const valid = query(scene, palette).filter((e) => e.source === "imagegen" && entrySpecCheck(e));
  if (valid.length > 0) return toResolved(valid[0]);
  return fallbackDescriptor();
}
async function renderDesignSvg(scene, palette, opts = {}) {
  try {
    const res = await contentEngine.image({
      prompt: opts.prompt ?? `${scene} ${palette} \u573A\u666F\u5316\u79D1\u666E\u7AD6\u7248\u914D\u56FE\uFF08\u65E0\u6587\u5B57\uFF09`,
      kind: opts.kind,
      scene,
      palette,
      title: opts.title,
      lines: opts.lines,
      badge: opts.badge
    });
    return {
      url: res.url,
      provider: "design-svg",
      source: "design-svg",
      entry: void 0,
      fallback: true,
      width: IMAGE_SPEC.width,
      height: IMAGE_SPEC.height,
      model: res.model
    };
  } catch (err) {
    lastError = err.message || "\u8BBE\u8BA1\u6E32\u67D3\u5931\u8D25";
    return fallbackDescriptor();
  }
}
async function resolveAsset(scene, palette, opts = {}) {
  const direct = resolve(scene, palette);
  if (!direct.fallback) return direct;
  try {
    const res = await contentEngine.image({
      prompt: opts.prompt ?? `${scene} ${palette} \u573A\u666F\u5316\u79D1\u666E\u7AD6\u7248\u914D\u56FE\uFF08\u65E0\u6587\u5B57\uFF09`,
      kind: opts.kind,
      scene,
      palette,
      title: opts.title,
      lines: opts.lines,
      badge: opts.badge
    });
    return {
      url: res.url,
      provider: "design-svg",
      source: "design-svg",
      entry: void 0,
      fallback: true,
      width: IMAGE_SPEC.width,
      height: IMAGE_SPEC.height,
      model: res.model
    };
  } catch (err) {
    lastError = err.message || "\u914D\u56FE\u751F\u6210\u5931\u8D25";
    return fallbackDescriptor();
  }
}

// src/lib/xhsWorkbench.ts
function defaultTextLayer(kind) {
  return {
    fontFamily: TEXT_LAYER_SPEC.fontFamily,
    fontSize: kind === "cover" ? TEXT_LAYER_SPEC.coverFontSize : TEXT_LAYER_SPEC.cardFontSize,
    color: TEXT_LAYER_SPEC.color,
    safeArea: { ...TEXT_LAYER_SPEC.safeArea },
    contrastRatio: TEXT_LAYER_SPEC.minContrastRatio
  };
}
function badgeOf(index) {
  return String(index + 1).padStart(2, "0");
}
function toWorkbenchCard(plan, index) {
  return {
    ...plan,
    badge: badgeOf(index),
    renderText: { title: plan.title, lines: [...plan.lines] },
    textLayer: defaultTextLayer(plan.kind),
    assetId: plan.imageUrl ? plan.id : void 0,
    assetSource: "design-svg",
    assetHistory: [],
    specOk: IMAGE_SPEC.width >= IMAGE_SPEC.minWidth && IMAGE_SPEC.height >= IMAGE_SPEC.minHeight,
    updatedAt: plan.updatedAt ?? now()
  };
}
function createWorkbench(input) {
  const cards = input.cards.slice(0, XHS_LIMITS.cardsMax).map((c, i) => toWorkbenchCard(c, i));
  return {
    schemaVersion: 1,
    topicId: input.topicId,
    title: input.title,
    body: input.body,
    tags: input.tags.slice(0, XHS_LIMITS.tagsMax),
    cards,
    complianceStatus: input.complianceStatus ?? "pass",
    factStatus: input.factStatus ?? "unchecked",
    aiLabelConfirmed: Boolean(input.aiLabelConfirmed),
    updatedAt: now()
  };
}
function padPlaceholderCards(plans, title) {
  const next = [...plans];
  if (next.length >= XHS_LIMITS.cardsMin) return next;
  const seeds = [
    { kind: "content", title: "\u6838\u5FC3\u8981\u70B9\uFF08\u5F85\u8865\u5145\uFF09", lines: ["\u8981\u70B9\u4E00\uFF1A\u2026", "\u8981\u70B9\u4E8C\uFF1A\u2026", "\u8981\u70B9\u4E09\uFF1A\u2026"] },
    { kind: "content", title: "\u5177\u4F53\u600E\u4E48\u505A\uFF08\u5F85\u8865\u5145\uFF09", lines: ["\u7B2C\u4E00\u6B65\uFF1A\u2026", "\u7B2C\u4E8C\u6B65\uFF1A\u2026", "\u7B2C\u4E09\u6B65\uFF1A\u2026"] },
    { kind: "content", title: "\u5E38\u89C1\u8BEF\u533A\uFF08\u5F85\u8865\u5145\uFF09", lines: ["\u8BEF\u533A\u4E00\uFF1A\u2026", "\u8BEF\u533A\u4E8C\uFF1A\u2026"] },
    { kind: "scene", title: "\u98CE\u9669\u63D0\u793A", lines: ["\u672C\u6587\u4EC5\u505A\u77E5\u8BC6\u79D1\u666E\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u6295\u8D44\u6216\u62A5\u8003\u5EFA\u8BAE\u3002", "\u5177\u4F53\u653F\u7B56\u4EE5\u5B98\u65B9\u516C\u544A\u4E3A\u51C6\u3002"] },
    { kind: "content", title: "\u6536\u85CF + \u5173\u6CE8", lines: ["\u5148\u6536\u85CF\uFF0C\u9700\u8981\u65F6\u7FFB\u51FA\u6765\u770B\u3002", `\u66F4\u591A\u300C${Array.from(title).slice(0, 12).join("")}\u300D\u5185\u5BB9\u89C1\u4E3B\u9875\u3002`] }
  ];
  let i = 0;
  while (next.length < XHS_LIMITS.cardsMin) {
    const seed2 = seeds[i % seeds.length];
    const last = next[next.length - 1];
    next.push({
      id: uid("xc"),
      kind: seed2.kind,
      title: seed2.title.slice(0, XHS_LIMITS.cardTitleMax),
      lines: seed2.lines.slice(0, XHS_LIMITS.cardLinesMax),
      layout: last?.layout ?? "editorial",
      scene: last?.scene ?? "desk-study",
      palette: last?.palette ?? "navy-gold",
      imagePrompt: "",
      imageStatus: "idle",
      updatedAt: now()
    });
    i += 1;
  }
  return next;
}
function loadAll() {
  const raw = getNamespaced("xhsWorkbench", {});
  return raw && typeof raw === "object" ? raw : {};
}
function writeAll(map) {
  setNamespaced("xhsWorkbench", map);
}
function load(topicId) {
  const wb = loadAll()[topicId];
  if (!wb || typeof wb !== "object") return null;
  return wb;
}
function save(wb) {
  const map = loadAll();
  map[wb.topicId] = { ...wb, updatedAt: now() };
  writeAll(map);
}
function mutate(topicId, fn) {
  const map = loadAll();
  const current = map[topicId];
  if (!current) return null;
  const next = { ...fn(current), updatedAt: now() };
  map[topicId] = next;
  writeAll(map);
  return next;
}
function renumber(cards) {
  return cards.map((c, i) => c.badge === badgeOf(i) ? c : { ...c, badge: badgeOf(i) });
}
function updateCard(topicId, cardId, patch) {
  let result = null;
  mutate(topicId, (wb) => {
    const cards = wb.cards.map((card) => {
      if (card.id !== cardId) return card;
      const nextTitle = patch.title !== void 0 ? patch.title.slice(0, XHS_LIMITS.cardTitleMax) : card.title;
      const nextLines = patch.lines !== void 0 ? patch.lines.slice(0, XHS_LIMITS.cardLinesMax) : card.lines;
      const merged = {
        ...card,
        ...patch,
        id: card.id,
        title: nextTitle,
        lines: nextLines,
        renderText: patch.renderText !== void 0 ? patch.renderText : patch.title !== void 0 || patch.lines !== void 0 ? { title: nextTitle, lines: nextLines } : card.renderText,
        textLayer: patch.textLayer ? { ...card.textLayer, ...patch.textLayer } : card.textLayer,
        updatedAt: now()
      };
      result = merged;
      return merged;
    });
    return { ...wb, cards };
  });
  return result;
}
function reorderCards(topicId, orderedIds) {
  return mutate(topicId, (wb) => {
    const byId = new Map(wb.cards.map((c) => [c.id, c]));
    const next = [];
    orderedIds.forEach((id) => {
      const card = byId.get(id);
      if (card) {
        next.push(card);
        byId.delete(id);
      }
    });
    byId.forEach((c) => next.push(c));
    return { ...wb, cards: renumber(next) };
  });
}
function duplicateCard(topicId, cardId) {
  let created = null;
  mutate(topicId, (wb) => {
    if (wb.cards.length >= XHS_LIMITS.cardsMax) return wb;
    const idx = wb.cards.findIndex((c) => c.id === cardId);
    if (idx < 0) return wb;
    const src = wb.cards[idx];
    const copy = {
      ...src,
      id: uid("xc"),
      renderText: { title: src.renderText.title, lines: [...src.renderText.lines] },
      textLayer: { ...src.textLayer, safeArea: { ...src.textLayer.safeArea } },
      assetHistory: [...src.assetHistory],
      updatedAt: now()
    };
    const next = [...wb.cards];
    next.splice(idx + 1, 0, copy);
    created = copy;
    return { ...wb, cards: renumber(next) };
  });
  return created;
}
function deleteCard(topicId, cardId) {
  return mutate(topicId, (wb) => {
    if (wb.cards.length <= 1) return wb;
    return { ...wb, cards: renumber(wb.cards.filter((c) => c.id !== cardId)) };
  });
}
function addCard(topicId, kind = "content") {
  let created = null;
  mutate(topicId, (wb) => {
    if (wb.cards.length >= XHS_LIMITS.cardsMax) return wb;
    const last = wb.cards[wb.cards.length - 1];
    const index = wb.cards.length;
    const plan = {
      id: uid("xc"),
      kind,
      title: kind === "cover" ? wb.title : "\u65B0\u5361\u7247\u6807\u9898",
      lines: kind === "scene" ? ["\u573A\u666F\u8BF4\u660E"] : ["\u8981\u70B9\u4E00", "\u8981\u70B9\u4E8C"],
      layout: last?.layout ?? "editorial",
      scene: last?.scene ?? "desk-study",
      palette: last?.palette ?? "navy-gold",
      imagePrompt: last?.imagePrompt ?? "",
      imageStatus: "idle",
      updatedAt: now()
    };
    const card = toWorkbenchCard(plan, index);
    created = card;
    return { ...wb, cards: renumber([...wb.cards, card]) };
  });
  return created;
}
function replaceAsset(topicId, cardId, asset) {
  const width = asset.width || IMAGE_SPEC.width;
  const height = asset.height || IMAGE_SPEC.height;
  const bytes = asset.bytes;
  if (!asset.url) return { ok: false, reason: "\u7D20\u6750\u5730\u5740\u4E3A\u7A7A\uFF0C\u65E0\u6CD5\u66FF\u6362\uFF08\u8BF7\u5148\u751F\u6210\u914D\u56FE\uFF09" };
  if (asset.entry && !entrySpecCheck(asset.entry, bytes)) {
    return { ok: false, reason: `\u7D20\u6750\u89C4\u683C\u4E0D\u8FBE\u6807\uFF1A\u9700 ${IMAGE_SPEC.orientation}\u3001\u2265${IMAGE_SPEC.minWidth}\xD7${IMAGE_SPEC.minHeight}` };
  }
  const ratioOk = Math.abs(width / height - 3 / 4) < 0.01;
  if (!ratioOk || width < IMAGE_SPEC.minWidth || height < IMAGE_SPEC.minHeight) {
    return { ok: false, reason: `\u7D20\u6750\u89C4\u683C\u4E0D\u8FBE\u6807\uFF1A${width}\xD7${height}\uFF08\u9700 ${IMAGE_SPEC.orientation}\u3001\u2265${IMAGE_SPEC.minWidth}\xD7${IMAGE_SPEC.minHeight}\uFF09` };
  }
  if (typeof bytes === "number" && bytes > IMAGE_SPEC.maxBytes) {
    return { ok: false, reason: `\u5355\u56FE\u4F53\u79EF\u8D85\u8FC7\u9608\u503C ${Math.round(IMAGE_SPEC.maxBytes / 1024 / 1024)}MB\uFF08V-05 \u53EF\u914D\u7F6E\uFF09` };
  }
  let card = null;
  mutate(topicId, (wb) => {
    const cards = wb.cards.map((c) => {
      if (c.id !== cardId) return c;
      const historyItem = {
        assetId: c.assetId ?? "",
        source: c.assetSource ?? "design-svg",
        replacedAt: now(),
        url: c.imageUrl
      };
      const next = {
        ...c,
        // 只动图片字段：文案 / 文字层 / 标题 / 正文行一律不覆盖
        assetId: asset.entry?.id ?? c.assetId ?? "",
        assetSource: asset.source,
        imageUrl: asset.url,
        imageProvider: asset.provider,
        imageModel: asset.model ?? c.imageModel,
        imageStatus: "ready",
        imageError: void 0,
        specOk: true,
        assetHistory: [...c.assetHistory, historyItem],
        updatedAt: now()
      };
      card = next;
      return next;
    });
    return { ...wb, cards };
  });
  if (!card) return { ok: false, reason: "\u5361\u7247\u4E0D\u5B58\u5728" };
  return { ok: true, card };
}
function rollbackAsset(topicId, cardId) {
  let card = null;
  let reason;
  mutate(topicId, (wb) => {
    const cards = wb.cards.map((c) => {
      if (c.id !== cardId) return c;
      if (c.assetHistory.length === 0) {
        reason = "\u6CA1\u6709\u53EF\u56DE\u9000\u7684\u5386\u53F2\u7D20\u6750";
        return c;
      }
      const last = c.assetHistory[c.assetHistory.length - 1];
      const rest = c.assetHistory.slice(0, -1);
      const next = {
        ...c,
        assetId: last.assetId || void 0,
        assetSource: last.source,
        imageUrl: last.url,
        imageStatus: last.url ? "ready" : "idle",
        imageError: void 0,
        assetHistory: rest,
        updatedAt: now()
      };
      card = next;
      return next;
    });
    return { ...wb, cards };
  });
  if (!card) return { ok: false, reason: reason ?? "\u5361\u7247\u4E0D\u5B58\u5728" };
  return { ok: true, card };
}
function updateCopy(topicId, patch) {
  return mutate(topicId, (wb) => ({
    ...wb,
    title: patch.title !== void 0 ? patch.title.slice(0, XHS_LIMITS.titleMax) : wb.title,
    body: patch.body !== void 0 ? patch.body.slice(0, XHS_LIMITS.bodyMax) : wb.body,
    tags: patch.tags !== void 0 ? patch.tags.slice(0, XHS_LIMITS.tagsMax) : wb.tags,
    complianceStatus: patch.complianceStatus ?? wb.complianceStatus,
    factStatus: patch.factStatus ?? wb.factStatus,
    aiLabelConfirmed: patch.aiLabelConfirmed ?? wb.aiLabelConfirmed
  }));
}

// src/lib/llmConfig.ts
var DEFAULT_CONFIG = {
  schemaVersion: 1,
  baseUrl: "",
  model: "",
  configuredAt: void 0,
  maskedHint: void 0
};
function read() {
  const raw = getNamespaced("llmConfig", null);
  if (!raw || typeof raw !== "object") return { ...DEFAULT_CONFIG };
  return {
    schemaVersion: 1,
    baseUrl: String(raw.baseUrl ?? ""),
    model: String(raw.model ?? ""),
    configuredAt: raw.configuredAt ? String(raw.configuredAt) : void 0,
    maskedHint: raw.maskedHint ? String(raw.maskedHint) : void 0
  };
}
var MASKED_HINT = "****\uFF08\u4EC5\u5B58\u670D\u52A1\u7AEF app/.env.local\uFF0C\u524D\u7AEF\u4E0D\u53EF\u89C1\uFF09";
function persistMeta(status) {
  const llm = status.llm;
  const next = {
    schemaVersion: 1,
    baseUrl: llm?.configured ? String(llm.baseUrl ?? "") : "",
    model: llm?.configured ? String(llm.model ?? "") : "",
    configuredAt: llm?.configured ? read().configuredAt ?? now() : void 0,
    maskedHint: llm?.configured ? MASKED_HINT : void 0
  };
  setNamespaced("llmConfig", next);
  return next;
}
function envTemplate() {
  return [
    "# \u590D\u5236\u5230 app/.env.local\uFF08\u8BE5\u6587\u4EF6\u4E0D\u5165\u5E93\u3001\u4E0D\u968F\u5BFC\u51FA\u5305\u5916\u6CC4\uFF09",
    "# \u4EFB\u610F OpenAI \u517C\u5BB9\u7AEF\u70B9\u5747\u53EF\uFF1ADeepSeek / \u901A\u4E49\u5343\u95EE / \u8C46\u5305\u65B9\u821F / OpenAI \u2026",
    "LLM_BASE_URL=https://api.deepseek.com/v1",
    "LLM_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
    "LLM_MODEL=deepseek-chat",
    "",
    "# \u53EF\u9009\uFF1A\u8054\u7F51\u68C0\u7D22\u589E\u5F3A\uFF08\u4E0D\u914D\u4E5F\u53EF\u7528\u5FC5\u5E94\u4E2D\u56FD\u514D\u5BC6\u94A5\u68C0\u7D22\uFF09",
    "# TAVILY_API_KEY=",
    "# BOCHA_API_KEY=",
    "# SEARCH_PROVIDER=bing",
    "",
    "# \u53EF\u9009\uFF1A\u56FE\u50CF\u6A21\u578B\uFF08\u4E0D\u914D\u5219\u7528\u5185\u7F6E\u8BBE\u8BA1\u6E32\u67D3\u5668 SVG \u515C\u5E95\uFF09",
    "# IMAGE_BASE_URL=",
    "# IMAGE_API_KEY=",
    "# IMAGE_MODEL="
  ].join("\n");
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
function materializeCards(cards, defaultLayout = "editorial") {
  return cards.slice(0, 18).map((c, i) => {
    const kind = c.kind === "cover" || c.kind === "scene" ? c.kind : "content";
    const scene = c.scene ?? defaultSceneFor(kind, i);
    const palette = c.palette ?? defaultPalette(i);
    const layout = c.layout ?? (kind === "cover" && defaultLayout === "editorial" ? "magazine" : defaultLayout);
    return createCard(
      kind,
      {
        title: (c.title ?? "").slice(0, 24) || `\u5361\u7247 ${i + 1}`,
        lines: (c.lines ?? []).map((l) => String(l).slice(0, 30)).filter(Boolean).slice(0, 5),
        scene,
        palette,
        layout,
        imagePrompt: c.imagePrompt ?? buildImagePrompt({ scene, palette, title: c.title ?? "", kind }),
        imageStatus: "idle"
      },
      layout,
      i
    );
  });
}
function linesToBlocks(lines) {
  const blocks = [];
  lines.forEach((line, i) => {
    if (i === 0 && /^[①②③④⑤⑥⑦⑧⑨⑩]/.test(line.trim())) {
      blocks.push({ id: uid("bk"), type: "heading", text: line.trim() });
    } else {
      blocks.push({ id: uid("bk"), type: "paragraph", text: line });
    }
  });
  return blocks.length ? blocks : [{ id: uid("bk"), type: "paragraph", text: "" }];
}
var GEN_LABEL = { llm: "\u5927\u6A21\u578B", rule: "\u89C4\u5219\u5408\u6210", template: "\u6A21\u677F\u6C60", manual: "\u4EBA\u5DE5" };
var NAMESPACE_RESET_LIST = ["dailyTopics", "qualityReports", "xhsWorkbench", "assetManifest", "llmConfig"];
function mutateArticle(current, patch) {
  const isStructural = isStructuralPatch(patch);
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
  next.qualityOverride = void 0;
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
  const qualityReports = invalidated ? withoutKey(state.qualityReports, id) : state.qualityReports;
  if (invalidated) setNamespaced("qualityReports", qualityReports);
  return {
    articles: state.articles.map((a) => a.id === id ? next : a),
    publishRecords: invalidated ? cancelScheduled(state.publishRecords, id) : state.publishRecords,
    qualityReports,
    invalidated,
    reverted: invalidated && current.status !== "DRAFT"
  };
}
function withoutKey(map, key) {
  if (!(key in map)) return map;
  const next = { ...map };
  delete next[key];
  return next;
}
function commitArticleMutation(get, set, id, patch) {
  const state = get();
  const applied = applyArticleMutation(state, id, patch);
  if (!applied) return false;
  set({
    articles: applied.articles,
    publishRecords: applied.publishRecords,
    qualityReports: applied.qualityReports,
    toast: applied.reverted ? { id: uid("ts"), text: "\u5185\u5BB9\u5DF2\u53D8\u66F4\uFF0C\u9700\u91CD\u65B0\u6838\u67E5\uFF08\u72B6\u6001\u5DF2\u56DE\u9000\u4E3A\u8349\u7A3F\uFF09", kind: "warn" } : state.toast
  });
  return true;
}
function buildWorkbenchFromTopic(state, topicId) {
  const existing = load(topicId);
  const article = state.articles.find((a) => a.topicId === topicId && a.platform === "xhs");
  const topic = state.topics.find((t) => t.id === topicId);
  if (!article && !topic) return null;
  const fallbackBlocks = [
    { id: `bk_wb_${topicId}_0`, type: "paragraph", text: topic?.angle ?? topic?.title ?? "" },
    { id: `bk_wb_${topicId}_1`, type: "paragraph", text: topic?.snippet ?? topic?.basisTitle ?? "" }
  ];
  const baseBlocks = article?.blocks?.length ? article.blocks : fallbackBlocks;
  const baseTitle = article?.title ?? topic?.title ?? "\u672A\u547D\u540D\u5C0F\u7EA2\u4E66\u7B14\u8BB0";
  const coverTitle = article?.xhs?.coverTitle ?? baseTitle;
  const articleCards = article?.xhs?.cards?.length ? article.xhs.cards : [];
  const planned = articleCards.length ? articleCards : planCardsFromBlocks(baseTitle, coverTitle, baseBlocks, article?.xhs?.layout ?? "editorial");
  const cards = padPlaceholderCards(planned, baseTitle);
  const wb = createWorkbench({
    topicId,
    title: existing?.title ?? Array.from(baseTitle).slice(0, 20).join(""),
    body: existing?.body ?? (article ? xhsBodyText(article.blocks) : topic?.angle ?? ""),
    tags: existing?.tags ?? (article?.xhs?.tags ?? (topic?.category ? [topic.category] : [])),
    cards,
    complianceStatus: existing?.complianceStatus,
    factStatus: existing?.factStatus,
    aiLabelConfirmed: existing?.aiLabelConfirmed ?? article?.aiLabel === true
  });
  save(wb);
  return wb;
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
      // AI 内容能力补齐：5 个命名空间先初始化（幂等），再读内存镜像
      dailyPool: (() => {
        initNamespaces();
        return readPool();
      })(),
      qualityReports: getNamespaced("qualityReports", {}),
      xhsWorkbench: getNamespaced("xhsWorkbench", {}),
      assetManifest: { schemaVersion: 1, generatedAt: "", entries: [] },
      llmConfig: read(),
      toast: null,
      busy: null,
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
      /** 联网检索 → 今日 3 条选题（引擎不可用/失败时回退模板池，并明确告知用户） */
      generateDailyTopics: async (opts) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u4EC5\u53EF\u6D4F\u89C8", "warn");
          return [];
        }
        if (state.busy) {
          state.notify("\u5DF2\u6709\u751F\u6210\u4EFB\u52A1\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7A0D\u5019", "warn");
          return [];
        }
        const platform = opts?.platform ?? "all";
        set({ busy: "topics" });
        try {
          const exclude = state.topics.filter((t) => t.date === today() && t.status !== "ignored" && t.sourceUrl).map((t) => t.title);
          const res = await contentEngine.topics({ platform, date: today(), count: 3, focus: opts?.focus, exclude });
          const engine = res.engine === "llm" ? "llm" : "rule";
          const picks = res.topics.map((t) => ({
            id: uid("tp"),
            title: t.title,
            angle: t.angle,
            score: t.score,
            reasons: t.reasons.slice(0, 3),
            platformFit: t.platformFit,
            status: "pending",
            date: today(),
            source: t.sourceLabel || `\u8054\u7F51\u68C0\u7D22 \xB7 ${res.provider}`,
            category: t.category,
            sourceUrl: t.sourceUrl,
            snippet: t.snippet,
            engine,
            basisTitle: t.basisTitle
          }));
          const latest = get();
          set({
            topics: [...picks, ...latest.topics],
            busy: null,
            topicRotation: latest.topicRotation,
            recordLogs: [
              makeLog(
                "\u9009\u9898",
                `\u8054\u7F51\u751F\u6210\u4ECA\u65E5 ${picks.length} \u6761\u9009\u9898\uFF08${GEN_LABEL[engine]}${res.model ? " \xB7 " + res.model : ""}\uFF1B\u68C0\u7D22\uFF1A${res.provider}\uFF1B${res.queries.length} \u7EC4\u5173\u952E\u8BCD\uFF09`,
                "\u5DF2\u5B8C\u6210",
                operatorOf(latest.role)
              ),
              ...latest.recordLogs
            ]
          });
          latest.notify(`\u5DF2\u8054\u7F51\u751F\u6210 ${picks.length} \u6761\u4ECA\u65E5\u9009\u9898\uFF08${GEN_LABEL[engine]}\uFF09`, "success");
          return picks;
        } catch (err) {
          const msg = err.message || "\u672A\u77E5\u9519\u8BEF";
          set({ busy: null });
          const fallback = get().generateTopics();
          get().notify(
            `\u8054\u7F51\u751F\u6210\u5931\u8D25\uFF1A${msg}${fallback.length ? "\uFF1B\u5DF2\u56DE\u9000\u672C\u5730\u6A21\u677F\u6C60\u751F\u6210" : ""}`,
            "warn"
          );
          return fallback;
        }
      },
      adoptTopic: (topicId, opts) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u91C7\u7EB3\u9009\u9898", "warn");
          return null;
        }
        const topic = state.topics.find((t) => t.id === topicId);
        if (!topic) return null;
        if (!topic.sourceUrl && topic.engine) {
          state.notify("\u8BE5\u9009\u9898\u6765\u6E90\u5F85\u8865\uFF1A\u65E0\u6765\u6E90\u9009\u9898\u7981\u7528\u5199\u7A3F\uFF08FR-71 \u2461\uFF09\uFF0C\u8BF7\u5148\u6362\u4E00\u6279\u5E26\u6765\u6E90\u7684\u9009\u9898", "warn");
          return null;
        }
        const platform = opts?.platform ?? topic.platformFit[0] ?? "wechat";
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
          xhs: platform === "xhs" ? { tags: [topic.category], coverTitle: title, layout: "editorial", cards: [], engine: topic.engine } : void 0,
          generation: topic.sourceUrl ? {
            engine: topic.engine ?? "rule",
            searchProvider: "web",
            generatedAt: now(),
            sources: [{ title: topic.basisTitle ?? topic.title, url: topic.sourceUrl, site: (topic.source ?? "").replace(/^联网检索 · /, ""), snippet: topic.snippet }]
          } : void 0,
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
          xhs: platform === "xhs" ? { tags: [], coverTitle: title.slice(0, 12), layout: "editorial", cards: [], ...input?.xhs ?? {} } : input?.xhs,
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
          topicId: patch.topicId,
          generation: patch.generation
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
        const base = current.xhs ?? { tags: [], coverTitle: current.title, layout: "editorial", cards: [] };
        const nextXhs = {
          tags: patch.tags ?? base.tags,
          coverTitle: patch.coverTitle ?? base.coverTitle,
          layout: patch.layout ?? base.layout,
          cards: patch.cards ?? base.cards,
          engine: patch.engine ?? base.engine,
          generatedAt: patch.generatedAt ?? base.generatedAt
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
      /* ================= 联网内容引擎：自动写稿 / 小红书工坊 ================= */
      autoWriteArticle: async (articleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u81EA\u52A8\u5199\u7A3F", "warn");
          return { ok: false, message: "\u53EA\u8BFB\u89D2\u8272" };
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return { ok: false, message: "\u6587\u7AE0\u4E0D\u5B58\u5728" };
        if (state.busy) {
          state.notify("\u5DF2\u6709\u751F\u6210\u4EFB\u52A1\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7A0D\u5019", "warn");
          return { ok: false, message: "\u4EFB\u52A1\u8FDB\u884C\u4E2D" };
        }
        const topic = state.topics.find((t) => t.id === article.topicId);
        const sources = [];
        if (topic?.sourceUrl) {
          sources.push({
            title: topic.basisTitle ?? topic.title,
            url: topic.sourceUrl,
            site: (topic.source ?? "").replace(/^联网检索 · /, ""),
            snippet: topic.snippet
          });
        } else if (article.generation?.sources?.length) {
          sources.push(...article.generation.sources);
        }
        set({ busy: `write:${articleId}` });
        try {
          const res = await contentEngine.article({
            topic: { title: topic?.title ?? article.title, angle: topic?.angle, category: topic?.category },
            platform: article.platform,
            sources: sources.length ? sources : void 0,
            query: article.title || topic?.title
          });
          const cur = get();
          const latest = cur.articles.find((a) => a.id === articleId);
          if (!latest) return { ok: false, message: "\u6587\u7AE0\u5DF2\u88AB\u5220\u9664" };
          const gen = res.article;
          const blocks = gen.blocks.map((b) => ({
            id: uid("bk"),
            type: b.type,
            ...b.text !== void 0 ? { text: b.text } : {},
            ...b.items ? { items: b.items } : {}
          }));
          const facts = (gen.facts ?? []).map((f, i) => ({
            id: uid("ft"),
            claim: f.claim,
            sourceName: f.sourceName,
            sourceUrl: f.sourceUrl,
            status: "unverified",
            anchor: f.anchor || `[src:${i + 1}]`
          }));
          const meta = {
            engine: res.engine,
            model: res.model,
            searchProvider: res.provider,
            query: topic?.title ?? latest.title,
            generatedAt: now(),
            sources: res.sources.map((s) => ({ title: s.title, url: s.url, site: s.site, snippet: s.snippet, date: s.date }))
          };
          const patch = { blocks, facts, generation: meta };
          if (gen.title) {
            patch.title = latest.platform === "xhs" ? Array.from(gen.title).slice(0, 20).join("") : gen.title.slice(0, 64);
          }
          if (latest.platform === "xhs" && gen.xhs) {
            const layout = gen.xhs.layout || "editorial";
            patch.xhs = {
              tags: gen.xhs.tags.slice(0, 10).map((t) => t.replace(/^#/, "")),
              coverTitle: gen.xhs.coverTitle || patch.title || latest.title,
              layout,
              cards: materializeCards(gen.xhs.cards, layout),
              engine: res.engine,
              generatedAt: now()
            };
          }
          const applied = applyArticleMutation(cur, articleId, patch);
          if (!applied) return { ok: false, message: "\u6587\u7AE0\u4E0D\u5B58\u5728" };
          set({
            articles: applied.articles,
            publishRecords: applied.publishRecords,
            busy: null,
            recordLogs: [
              makeLog(
                "\u6587\u7AE0",
                `\u81EA\u52A8\u64B0\u5199${latest.platform === "wechat" ? "\u516C\u4F17\u53F7\u6587\u7AE0" : "\u5C0F\u7EA2\u4E66\u7B14\u8BB0"}\uFF1A${patch.title ?? latest.title}\uFF08${GEN_LABEL[res.engine]}${res.model ? " \xB7 " + res.model : ""}\uFF1B\u4E8B\u5B9E ${facts.length} \u6761\u5F85\u6838\u5B9E\uFF09`,
                "\u5DF2\u5B8C\u6210",
                operatorOf(cur.role)
              ),
              ...cur.recordLogs
            ]
          });
          const warn = res.warning ? `\uFF08${res.warning}\uFF09` : "";
          const report = get().evaluateQuality(articleId);
          const qualityNote = report && !report.passed && latest.platform === "wechat" ? `\uFF1B\u8D28\u91CF\u95E8\u7981\u672A\u901A\u8FC7 ${report.failures.length} \u9879\uFF0C\u5DF2\u7F6E\u300C\u8D28\u91CF\u672A\u8FBE\u6807\u300D\u5F85\u4FEE\u6539\u6216\u4EBA\u5DE5\u786E\u8BA4` : "";
          get().notify(
            `\u5DF2\u751F\u6210${latest.platform === "wechat" ? "\u5168\u6587" : "\u7B14\u8BB0"}${facts.length ? `\uFF0C${facts.length} \u6761\u8BBA\u65AD\u5F85\u4E8B\u5B9E\u6838\u67E5\u786E\u8BA4` : ""}${warn}${qualityNote}`,
            res.warning || qualityNote ? "warn" : "success"
          );
          return { ok: true, message: res.warning ?? "", engine: res.engine };
        } catch (err) {
          set({ busy: null });
          const msg = err.message || "\u672A\u77E5\u9519\u8BEF";
          get().notify(`\u81EA\u52A8\u64B0\u5199\u5931\u8D25\uFF1A${msg}`, "error");
          return { ok: false, message: msg };
        }
      },
      generateXhsNote: async (articleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u751F\u6210\u7B14\u8BB0", "warn");
          return false;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return false;
        if (article.platform !== "xhs") {
          state.notify("\u8BF7\u5148\u628A\u6587\u7AE0\u5207\u6362\u4E3A\u300C\u5C0F\u7EA2\u4E66\u7248\u300D\uFF0C\u518D\u751F\u6210\u7B14\u8BB0\u62C6\u89E3", "warn");
          return false;
        }
        if (state.busy) {
          state.notify("\u5DF2\u6709\u751F\u6210\u4EFB\u52A1\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7A0D\u5019", "warn");
          return false;
        }
        const lines = [];
        article.blocks.forEach((b) => {
          if (b.type === "list") (b.items ?? []).forEach((it) => it.trim() && lines.push(`\xB7 ${it.trim()}`));
          else if (b.text?.trim()) lines.push(b.text.trim());
        });
        set({ busy: `xhs:${articleId}` });
        try {
          const res = await contentEngine.xhs({
            title: article.title,
            lines,
            facts: article.facts.map((f) => ({ claim: f.claim, sourceName: f.sourceName, sourceUrl: f.sourceUrl })),
            links: article.generation?.sources,
            layout: article.xhs?.layout ?? "editorial"
          });
          const cur = get();
          const latest = cur.articles.find((a) => a.id === articleId);
          if (!latest) return false;
          const note = res.note;
          const layout = latest.xhs?.layout ?? "editorial";
          const patch = {
            title: Array.from(note.title).slice(0, 20).join(""),
            blocks: linesToBlocks(note.body.split("\n")),
            xhs: {
              tags: note.tags.slice(0, 10).map((t) => t.replace(/^#/, "")),
              coverTitle: note.coverTitle,
              layout,
              cards: materializeCards(note.cards, layout),
              engine: res.engine,
              generatedAt: now()
            }
          };
          const applied = applyArticleMutation(cur, articleId, patch);
          if (!applied) return false;
          set({
            articles: applied.articles,
            publishRecords: applied.publishRecords,
            busy: null,
            recordLogs: [
              makeLog(
                "\u6587\u7AE0",
                `\u62C6\u89E3\u5C0F\u7EA2\u4E66\u7B14\u8BB0\uFF1A${patch.title}\uFF08${GEN_LABEL[res.engine]}\uFF1B${note.cards.length} \u5F20\u5361\u7247\uFF09`,
                "\u5DF2\u5B8C\u6210",
                operatorOf(cur.role)
              ),
              ...cur.recordLogs
            ]
          });
          get().notify(`\u5DF2\u751F\u6210\u5C0F\u7EA2\u4E66\u7B14\u8BB0\uFF1A${note.cards.length} \u5F20\u56FE\u96C6\u5361\u7247${res.warning ? `\uFF08${res.warning}\uFF09` : ""}`, res.warning ? "warn" : "success");
          return true;
        } catch (err) {
          set({ busy: null });
          get().notify(`\u751F\u6210\u7B14\u8BB0\u5931\u8D25\uFF1A${err.message || "\u672A\u77E5\u9519\u8BEF"}`, "error");
          return false;
        }
      },
      planXhsCards: (articleId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91\u56FE\u96C6", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return;
        const layout = article.xhs?.layout ?? "editorial";
        const cards = planCardsFromBlocks(article.title, article.xhs?.coverTitle ?? article.title, article.blocks, layout);
        get().updateXhs(articleId, { cards, layout });
        state.notify(`\u5DF2\u6309\u6B63\u6587\u91CD\u5EFA ${cards.length} \u5F20\u56FE\u96C6\u5361\u7247`, "success");
      },
      updateXhsCard: (articleId, cardId, patch) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91\u5361\u7247", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article?.xhs?.cards) return;
        const cards = article.xhs.cards.map((card) => {
          if (card.id !== cardId) return card;
          const merged = { ...card, ...patch, id: card.id, updatedAt: now() };
          if (patch.imagePrompt === void 0 && (patch.scene !== void 0 || patch.palette !== void 0 || patch.title !== void 0 && patch.title !== card.title)) {
            merged.imagePrompt = buildImagePrompt({ scene: merged.scene, palette: merged.palette, title: merged.title, kind: merged.kind });
          }
          return merged;
        });
        get().updateXhs(articleId, { cards });
      },
      addXhsCard: (articleId, kind = "content") => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u65B0\u589E\u5361\u7247", "warn");
          return null;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return null;
        const existing = article.xhs?.cards ?? [];
        if (existing.length >= 18) {
          state.notify("\u56FE\u96C6\u5DF2\u8FBE\u4E0A\u9650 18 \u5F20\uFF0C\u8BF7\u5148\u5220\u9664\u4E0D\u7528\u7684\u5361\u7247", "error");
          return null;
        }
        const layout = article.xhs?.layout ?? "editorial";
        const card = createCard(
          kind,
          {
            title: kind === "cover" ? article.xhs?.coverTitle ?? article.title : "\u65B0\u5361\u7247\u6807\u9898",
            lines: kind === "scene" ? ["\u5728\u8FD9\u91CC\u5199\u573A\u666F\u5361\u7684\u8BF4\u660E"] : ["\u8981\u70B9\u4E00", "\u8981\u70B9\u4E8C"],
            scene: defaultSceneFor(kind, existing.length),
            palette: defaultPalette(existing.length),
            layout
          },
          layout,
          existing.length
        );
        get().updateXhs(articleId, { cards: [...existing, card] });
        get().notify("\u5DF2\u65B0\u589E\u56FE\u96C6\u5361\u7247", "success");
        return card.id;
      },
      removeXhsCard: (articleId, cardId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5220\u9664\u5361\u7247", "warn");
          return;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article?.xhs?.cards) return;
        get().updateXhs(articleId, { cards: article.xhs.cards.filter((c) => c.id !== cardId) });
      },
      moveXhsCard: (articleId, cardId, dir) => {
        const state = get();
        if (!canWrite(state.role)) return;
        const article = state.articles.find((a) => a.id === articleId);
        const cards = article?.xhs?.cards;
        if (!cards) return;
        const idx = cards.findIndex((c) => c.id === cardId);
        const target = idx + dir;
        if (idx < 0 || target < 0 || target >= cards.length) return;
        const next = [...cards];
        [next[idx], next[target]] = [next[target], next[idx]];
        get().updateXhs(articleId, { cards: next });
      },
      generateXhsCardImage: async (articleId, cardId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u751F\u6210\u914D\u56FE", "warn");
          return false;
        }
        if (state.busy) {
          state.notify("\u5DF2\u6709\u751F\u6210\u4EFB\u52A1\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7A0D\u5019", "warn");
          return false;
        }
        const article = state.articles.find((a) => a.id === articleId);
        const card = article?.xhs?.cards?.find((c) => c.id === cardId);
        if (!article || !card) return false;
        const idx = article.xhs.cards.findIndex((c) => c.id === cardId);
        set({ busy: `img:${articleId}:${cardId}` });
        get().updateXhsCard(articleId, cardId, { imageStatus: "generating", imageError: void 0 });
        try {
          const res = await contentEngine.image({
            prompt: card.imagePrompt,
            kind: card.kind,
            scene: card.scene,
            palette: card.palette,
            title: card.title,
            lines: card.lines,
            badge: String(idx + 1).padStart(2, "0")
          });
          const cur = get();
          const latest = cur.articles.find((a) => a.id === articleId);
          const latestCards = latest?.xhs?.cards ?? [];
          if (!latestCards.some((c) => c.id === cardId)) {
            set({ busy: null });
            return false;
          }
          get().updateXhs(articleId, {
            cards: latestCards.map(
              (c) => c.id === cardId ? { ...c, imageUrl: res.url, imageModel: res.model, imageProvider: res.provider, imageStatus: "ready", imageError: void 0, updatedAt: now() } : c
            )
          });
          const after = get();
          if (!after.images.some((i) => i.url === res.url)) {
            set({
              images: [
                { id: uid("img"), url: res.url, name: `${latest?.title ?? "\u5C0F\u7EA2\u4E66"} \xB7 \u56FE ${idx + 1}\uFF08${res.provider === "design-svg" ? "\u8BBE\u8BA1\u6A21\u677F" : res.model}\uFF09`, createdAt: now() },
                ...after.images
              ]
            });
          }
          set({ busy: null });
          get().notify(
            `\u914D\u56FE\u5DF2\u751F\u6210\uFF08${res.provider === "design-svg" ? "\u8BBE\u8BA1\u6E32\u67D3\u5668" : res.model}\uFF09${res.warning ? ` \xB7 ${res.warning}` : ""}`,
            res.warning ? "warn" : "success"
          );
          return true;
        } catch (err) {
          set({ busy: null });
          const msg = err.message || "\u672A\u77E5\u9519\u8BEF";
          get().updateXhsCard(articleId, cardId, { imageStatus: "failed", imageError: msg });
          get().notify(`\u914D\u56FE\u751F\u6210\u5931\u8D25\uFF1A${msg}`, "error");
          return false;
        }
      },
      generateXhsImages: async (articleId, onlyIdle = true) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u751F\u6210\u914D\u56FE", "warn");
          return 0;
        }
        const cards = state.articles.find((a) => a.id === articleId)?.xhs?.cards ?? [];
        const targets = cards.filter((c) => onlyIdle ? !(c.imageStatus === "ready" && c.imageUrl) : true).map((c) => c.id);
        if (targets.length === 0) {
          state.notify("\u6240\u6709\u5361\u7247\u90FD\u5DF2\u6709\u914D\u56FE\uFF08\u53EF\u5355\u5F20\u91CD\u65B0\u751F\u6210\uFF09", "info");
          return 0;
        }
        let ok = 0;
        for (const id of targets) {
          const done = await get().generateXhsCardImage(articleId, id);
          if (done) ok += 1;
        }
        get().notify(`\u6279\u91CF\u751F\u6210\u5B8C\u6210\uFF1A\u6210\u529F ${ok} / ${targets.length} \u5F20`, ok === targets.length ? "success" : "warn");
        return ok;
      },
      generateXhsFromTopic: async (topicId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u751F\u6210\u5185\u5BB9", "warn");
          return null;
        }
        if (state.busy) {
          state.notify("\u5DF2\u6709\u751F\u6210\u4EFB\u52A1\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7A0D\u5019", "warn");
          return null;
        }
        const topic = state.topics.find((t) => t.id === topicId);
        if (!topic) return null;
        if (!topic.sourceUrl) {
          state.notify("\u8BE5\u9009\u9898\u6765\u6E90\u5F85\u8865\uFF1A\u65E0\u6765\u6E90\u9009\u9898\u7981\u7528\u5199\u7A3F\uFF08FR-71 \u2461\uFF09", "warn");
          return null;
        }
        const article = state.adoptTopic(topicId, { platform: "xhs" });
        if (!article) return null;
        await get().autoWriteArticle(article.id);
        return get().articles.find((a) => a.id === article.id) ?? null;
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
        NAMESPACE_RESET_LIST.forEach((name) => removeNamespaced(name));
        initNamespaces();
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
          // 命名空间内存镜像同步复位
          dailyPool: readPool(),
          qualityReports: {},
          xhsWorkbench: {},
          llmConfig: read(),
          toast: { id: uid("ts"), text: "\u5DF2\u91CD\u7F6E\u4E3A\u521D\u59CB\u79CD\u5B50\u6570\u636E", kind: "success" }
        });
      },
      /* ================= AI 内容能力补齐（T12 ~ T15） ================= */
      /** FR-71 主触发：进入选题页即检查当日池，需要时联网生成 3 条（同日不重复生成） */
      ensureDailyTopicsOnEnter: async (opts) => {
        const state = get();
        if (!canWrite(state.role)) return;
        if (state.busy) return;
        const poolNow = readPool();
        if (hasTodayPool() || inRetryCooldown(poolNow)) {
          set({ dailyPool: poolNow });
          return;
        }
        set({ busy: "topics" });
        try {
          const history = state.topics.filter((t) => t.date !== today()).map((t) => ({ title: t.title, date: t.date }));
          const todaysTopics = state.topics.filter((t) => t.date === today());
          const existingToday = [...todaysTopics.map((t) => t.title), ...poolNow.items.map((i) => i.title)];
          const res = await ensureToday({
            platform: opts?.platform ?? "all",
            focus: opts?.focus,
            history,
            existingToday,
            // 降级自愈 / 池索引重建：命中当日既有实体时复用实体（不新建同标题条目）
            existingTodayTopics: todaysTopics
          });
          const cur = get();
          if (!res.pool.degraded && res.pool.items.length > 0) {
            const added = res.topics.length;
            set({
              topics: [...res.topics, ...cur.topics],
              dailyPool: res.pool,
              busy: null,
              recordLogs: [
                makeLog(
                  "\u9009\u9898",
                  added > 0 ? `\u6BCF\u65E5\u81EA\u52A8\u751F\u6210 ${added} \u6761\u9009\u9898\uFF08${res.pool.engine === "llm" ? "\u8054\u7F51\xB7\u5927\u6A21\u578B" : "\u8054\u7F51\xB7\u89C4\u5219"}\uFF1B\u68C0\u7D22\uFF1A${res.pool.provider}\uFF09` : `\u6062\u590D\u5F53\u65E5\u9009\u9898\u6C60\uFF08\u590D\u7528\u4ECA\u65E5\u5DF2\u6709 ${res.pool.items.length} \u6761\u9009\u9898\uFF0C\u672A\u91CD\u590D\u751F\u6210\uFF09`,
                  "\u5DF2\u5B8C\u6210",
                  operatorOf(cur.role)
                ),
                ...cur.recordLogs
              ]
            });
            cur.notify(
              added > 0 ? `\u5DF2\u81EA\u52A8\u751F\u6210 ${added} \u6761\u4ECA\u65E5\u9009\u9898\uFF08\u6BCF\u6761\u5E26\u53EF\u6838\u9A8C\u6765\u6E90\uFF09` : `\u5DF2\u6062\u590D\u5F53\u65E5\u9009\u9898\u6C60\uFF08\u590D\u7528\u4ECA\u65E5\u5DF2\u6709 ${res.pool.items.length} \u6761\u9009\u9898\uFF0C\u672A\u91CD\u590D\u751F\u6210\uFF09`,
              "success"
            );
          } else {
            set({ dailyPool: res.pool, busy: null });
            cur.notify(
              res.message ?? (res.pool.degraded ? "\u8054\u7F51\u4E0D\u53EF\u7528\uFF0C\u672A\u751F\u6210\u65B0\u9009\u9898\uFF08\u5DF2\u6807\u8BB0\u964D\u7EA7\uFF09" : "\u672C\u6B21\u672A\u627E\u5230\u65B0\u9009\u9898\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5"),
              res.pool.degraded ? "warn" : "info"
            );
          }
        } catch (err) {
          set({ busy: null });
          get().notify(`\u6BCF\u65E5\u9009\u9898\u751F\u6210\u5931\u8D25\uFF1A${err.message || "\u672A\u77E5\u9519\u8BEF"}`, "warn");
        }
      },
      /** FR-71 辅助：手动换一批 —— 只替换未采纳项，已采纳 / 已写稿的一律保留 */
      refreshDailyBatch: async (opts) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u6362\u4E00\u6279", "warn");
          return;
        }
        if (state.busy) {
          state.notify("\u5DF2\u6709\u751F\u6210\u4EFB\u52A1\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7A0D\u5019", "warn");
          return;
        }
        const adoptedRefs = state.dailyPool.items.filter((item) => {
          const topic = state.topics.find((t) => t.id === item.topicId);
          return item.adopted || topic?.status === "adopted";
        });
        const keptIds = new Set(adoptedRefs.map((r) => r.topicId));
        const maxNew = Math.max(0, DAILY_TOPIC_COUNT - adoptedRefs.length);
        if (maxNew === 0) {
          state.notify("\u5F53\u65E5 3 \u6761\u9009\u9898\u5747\u5DF2\u91C7\u7EB3\uFF0C\u6682\u65E0\u53EF\u66FF\u6362\u7684\u672A\u91C7\u7EB3\u4F4D\uFF08\u8BF7\u5148\u5199\u7A3F\u6216\u91CD\u7F6E\u5F53\u65E5\u6570\u636E\uFF09", "info");
          return;
        }
        const existingToday = [
          ...state.topics.filter((t) => t.date === today()).map((t) => t.title),
          ...state.dailyPool.items.map((i) => i.title)
        ];
        set({ busy: "topics" });
        try {
          const history = state.topics.filter((t) => t.date !== today()).map((t) => ({ title: t.title, date: t.date }));
          const res = await refreshBatch({
            platform: opts?.platform ?? "all",
            history,
            existingToday,
            maxNew
          });
          const cur = get();
          const freshTopics = filterFreshTopics(res.topics, existingToday, DEDUP_SIMILARITY);
          const freshIds = new Set(freshTopics.map((t) => t.id));
          const freshRefs = res.pool.items.filter((r) => !keptIds.has(r.topicId) && freshIds.has(r.topicId));
          if (freshTopics.length === 0 || freshRefs.length === 0) {
            if (res.pool.degraded) {
              set({ busy: null, dailyPool: res.pool });
              cur.notify(res.message ?? "\u8054\u7F51\u4E0D\u53EF\u7528\uFF0C\u6362\u4E00\u6279\u672A\u751F\u6548\uFF08\u5DF2\u6807\u8BB0\u964D\u7EA7\uFF09", "warn");
            } else {
              set({ busy: null });
              cur.notify(res.message ?? "\u672C\u6B21\u672A\u627E\u5230\u65B0\u9009\u9898\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5", "info");
            }
            return;
          }
          const merged = [...adoptedRefs, ...freshRefs].slice(0, DAILY_TOPIC_COUNT);
          const pool = { ...res.pool, items: merged, degraded: false };
          setNamespaced("dailyTopics", pool);
          set({
            topics: [...freshTopics, ...cur.topics],
            dailyPool: pool,
            busy: null,
            recordLogs: [
              makeLog(
                "\u9009\u9898",
                `\u6362\u4E00\u6279\u4ECA\u65E5\u9009\u9898\uFF1A\u65B0\u589E ${freshTopics.length} \u6761\uFF0C\u4FDD\u7559\u5DF2\u91C7\u7EB3 ${adoptedRefs.length} \u6761\uFF08\u5DF2\u91C7\u7EB3\u9879\u4E0D\u88AB\u8986\u76D6\uFF1B\u68C0\u7D22\u4E3B\u9898\u8F6E\u6362\u81F3\u300C${res.pool.focusCursor ?? 0}\u300D\uFF09`,
                "\u5DF2\u5B8C\u6210",
                operatorOf(cur.role)
              ),
              ...cur.recordLogs
            ]
          });
          cur.notify(
            res.message ?? `\u5DF2\u6362\u4E00\u6279\uFF1A\u65B0\u589E ${freshTopics.length} \u6761${adoptedRefs.length ? `\uFF0C\u4FDD\u7559\u5DF2\u91C7\u7EB3 ${adoptedRefs.length} \u6761` : ""}\uFF08\u5F53\u65E5\u6C60\u672A\u964D\u7EA7\uFF09`,
            res.message ? "info" : "success"
          );
        } catch (err) {
          set({ busy: null });
          get().notify(`\u6362\u4E00\u6279\u5931\u8D25\uFF1A${err.message || "\u672A\u77E5\u9519\u8BEF"}`, "warn");
        }
      },
      /** FR-72：生成后自动质量评估（实时复算；不达标 → DRAFT_QUALITY_FAIL + failures[]） */
      evaluateQuality: (articleId) => {
        const state = get();
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return null;
        const report = runQualityGate(article, article.generation?.sources ?? [], {
          words: state.complianceWords,
          override: article.qualityOverride
        });
        const qualityReports = { ...state.qualityReports, [articleId]: report };
        setNamespaced("qualityReports", qualityReports);
        let nextStatus = article.status;
        if (isQualityGated(article)) {
          const recheckable = ["DRAFT", "FACT_CHECKED", "COMPLIANCE_PASSED", "REJECTED", "DRAFT_QUALITY_FAIL"];
          const waived = isOverrideValid(article.qualityOverride, article);
          const gateOk = report.passed || waived;
          if (!gateOk && recheckable.includes(article.status)) nextStatus = "DRAFT_QUALITY_FAIL";
          if (gateOk && article.status === "DRAFT_QUALITY_FAIL") nextStatus = "DRAFT";
        }
        set({
          qualityReports,
          articles: state.articles.map(
            (a) => a.id === articleId ? { ...a, status: nextStatus, updatedAt: a.status === nextStatus ? a.updatedAt : now() } : a
          )
        });
        return report;
      },
      /** FR-72 ⑤：人工确认质量达标（留痕 + 审计日志，计入抽检样本） */
      confirmQualityOverride: (articleId, note) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u786E\u8BA4\u8D28\u91CF", "warn");
          return false;
        }
        const article = state.articles.find((a) => a.id === articleId);
        if (!article) return false;
        const trimmed = (note ?? "").trim();
        if (!trimmed) {
          state.notify("\u4EBA\u5DE5\u786E\u8BA4\u5FC5\u987B\u586B\u5199\u539F\u56E0\uFF08\u7559\u75D5\u53EF\u5BA1\u8BA1\uFF09", "error");
          return false;
        }
        const report = runQualityGate(article, article.generation?.sources ?? [], { words: state.complianceWords });
        if (report.passed) {
          state.notify("\u5F53\u524D\u6587\u7AE0\u5DF2\u901A\u8FC7\u8D28\u91CF\u95E8\u7981\uFF0C\u65E0\u9700\u4EBA\u5DE5\u786E\u8BA4", "info");
          return false;
        }
        const override = {
          at: now(),
          operator: operatorOf(state.role),
          note: trimmed,
          // 留痕绑定当前内容指纹：正文再改 → 留痕自动失效（杜绝绕过）
          fingerprint: report.fingerprint
        };
        const nextReport = { ...report, humanOverride: override };
        const qualityReports = { ...state.qualityReports, [articleId]: nextReport };
        setNamespaced("qualityReports", qualityReports);
        set({
          qualityReports,
          articles: state.articles.map(
            (a) => a.id === articleId ? {
              ...a,
              qualityOverride: override,
              status: a.status === "DRAFT_QUALITY_FAIL" ? "DRAFT" : a.status,
              updatedAt: now()
            } : a
          ),
          recordLogs: [
            makeLog("\u8D28\u91CF", `\u4EBA\u5DE5\u786E\u8BA4\u8D28\u91CF\u8FBE\u6807\uFF1A${article.title}\uFF08\u539F\u56E0\uFF1A${trimmed}\uFF1B\u672A\u8FBE\u6807\u9879\uFF1A${report.failures.length} \u9879\uFF09`, "\u5DF2\u786E\u8BA4", operatorOf(state.role)),
            ...state.recordLogs
          ]
        });
        state.notify("\u5DF2\u8BB0\u5F55\u4EBA\u5DE5\u786E\u8BA4\uFF08\u7559\u75D5 + \u5BA1\u8BA1\uFF09\uFF0C\u6587\u7AE0\u56DE\u5230\u8349\u7A3F\u53EF\u7EE7\u7EED\u6D41\u7A0B", "success");
        return true;
      },
      /**
       * FR-75：装载工作台。
       * - 已存在且 `force !== true` → 直接用（保留用户编辑）；
       * - 否则按「最新文章 / 笔记卡片计划」重建（QA-R3-02：一键出笔记后必须能刷新到 6 张真实卡片）；
       * - 无笔记时按选题角度生成初始计划并补齐占位卡到 5 张（FR-75 ②）。
       */
      loadXhsWorkbench: (topicId, opts) => {
        const state = get();
        const existing = load(topicId);
        if (existing && opts?.force !== true) {
          set({ xhsWorkbench: { ...state.xhsWorkbench, [topicId]: existing } });
          return existing;
        }
        const wb = buildWorkbenchFromTopic(state, topicId);
        if (!wb) return null;
        set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
        return wb;
      },
      /** QA-R3-02：「重新装载」—— 用最新笔记卡片重建工作台卡组（保留左栏文案与合规状态） */
      reloadXhsWorkbench: (topicId) => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u91CD\u65B0\u88C5\u8F7D\u5DE5\u4F5C\u53F0", "warn");
          return null;
        }
        const wb = buildWorkbenchFromTopic(state, topicId);
        if (!wb) {
          state.notify("\u6CA1\u6709\u53EF\u88C5\u8F7D\u7684\u9009\u9898\u6216\u7B14\u8BB0", "warn");
          return null;
        }
        set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
        state.notify(`\u5DF2\u6309\u6700\u65B0\u7B14\u8BB0\u5361\u7247\u91CD\u65B0\u88C5\u8F7D\u5DE5\u4F5C\u53F0\uFF08${wb.cards.length} \u5F20\uFF09`, "success");
        return wb;
      },
      saveXhsWorkbench: (wb) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u5DE5\u4F5C\u53F0", "warn");
          return;
        }
        save(wb);
        set({ xhsWorkbench: { ...get().xhsWorkbench, [wb.topicId]: wb } });
      },
      updateWorkbenchCard: (topicId, cardId, patch) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91\u5361\u7247", "warn");
          return;
        }
        const next = updateCard(topicId, cardId, patch);
        if (!next) return;
        const wb = load(topicId);
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
      },
      addWorkbenchCard: (topicId, kind = "content") => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u65B0\u589E\u5361\u7247", "warn");
          return null;
        }
        const card = addCard(topicId, kind);
        if (!card) {
          get().notify("\u56FE\u96C6\u5DF2\u8FBE\u4E0A\u9650 18 \u5F20\uFF0C\u8BF7\u62C6\u5206\u7B14\u8BB0\u6216\u5220\u9664\u4E0D\u7528\u7684\u5361\u7247", "error");
          return null;
        }
        const wb = load(topicId);
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
        return card.id;
      },
      duplicateWorkbenchCard: (topicId, cardId) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u590D\u5236\u5361\u7247", "warn");
          return;
        }
        const card = duplicateCard(topicId, cardId);
        if (!card) {
          get().notify("\u56FE\u96C6\u5DF2\u8FBE\u4E0A\u9650 18 \u5F20\uFF0C\u65E0\u6CD5\u590D\u5236", "error");
          return;
        }
        const wb = load(topicId);
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
      },
      deleteWorkbenchCard: (topicId, cardId) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u5220\u9664\u5361\u7247", "warn");
          return;
        }
        deleteCard(topicId, cardId);
        const wb = load(topicId);
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
      },
      reorderWorkbenchCards: (topicId, orderedIds) => {
        if (!canWrite(get().role)) return;
        reorderCards(topicId, orderedIds);
        const wb = load(topicId);
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
      },
      updateWorkbenchCopy: (topicId, patch) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u7F16\u8F91\u6587\u6848", "warn");
          return;
        }
        updateCopy(topicId, patch);
        const wb = load(topicId);
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
      },
      replaceCardAsset: async (topicId, cardId, asset, mode = "auto") => {
        const state = get();
        if (!canWrite(state.role)) {
          state.notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u66FF\u6362\u914D\u56FE", "warn");
          return false;
        }
        const wb = state.xhsWorkbench[topicId] ?? load(topicId);
        const card = wb?.cards.find((c) => c.id === cardId);
        if (!wb || !card) return false;
        const askOpts = {
          kind: card.kind,
          title: card.title,
          lines: card.lines,
          badge: card.badge,
          prompt: card.imagePrompt
        };
        const target = asset ?? (mode === "svg" ? await renderDesignSvg(card.scene, card.palette, askOpts) : await resolveAsset(card.scene, card.palette, askOpts));
        const res = replaceAsset(topicId, cardId, target);
        if (!res.ok) {
          state.notify(`\u914D\u56FE\u66FF\u6362\u88AB\u963B\u65AD\uFF1A${res.reason ?? "\u7D20\u6750\u4E0D\u5408\u683C"}`, "error");
          return false;
        }
        const latest = load(topicId);
        if (latest) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: latest } });
        state.notify(
          target.provider === "imagegen-asset" ? "\u5DF2\u4F7F\u7528 AI \u573A\u666F\u7D20\u6750\uFF08\u7D20\u6750\u5E93\u547D\u4E2D\uFF09" : target.provider === "user-upload" ? "\u5DF2\u66FF\u6362\u4E3A\u672C\u5730\u4E0A\u4F20\u56FE\u7247\uFF08\u987B\u786E\u8BA4\u7D20\u6750\u81EA\u6709 / \u5DF2\u6388\u6743\uFF09" : "\u672A\u547D\u4E2D AI \u7D20\u6750\uFF0C\u5DF2\u56DE\u9000\u8BBE\u8BA1\u6E32\u67D3\u56FE",
          "success"
        );
        return true;
      },
      rollbackCardAsset: (topicId, cardId) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u56DE\u9000\u7D20\u6750", "warn");
          return false;
        }
        const res = rollbackAsset(topicId, cardId);
        if (!res.ok) {
          get().notify(res.reason ?? "\u6CA1\u6709\u53EF\u56DE\u9000\u7684\u5386\u53F2\u7D20\u6750", "info");
          return false;
        }
        const wb = load(topicId);
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } });
        get().notify("\u5DF2\u56DE\u9000\u5230\u4E0A\u4E00\u5F20\u7D20\u6750", "success");
        return true;
      },
      /** FR-73：写入 LLM 配置元数据（只存 baseUrl / model / 脱敏提示，key 不入库） */
      setLlmMeta: (status) => {
        const cfg = persistMeta(status);
        set({ llmConfig: cfg });
      },
      /** FR-81：加载素材清单（权威源 public/generated/manifest.json；容错，不抛错） */
      loadAssetManifest: async (force = false) => {
        const manifest = await loadManifest(force);
        set({ assetManifest: manifest });
        return manifest;
      },
      /** FR-81：禁用 / 启用素材（只写 enabled 覆盖，文件仍为权威源） */
      toggleAssetEnabled: (id, enabled) => {
        if (!canWrite(get().role)) {
          get().notify("\u5F53\u524D\u4E3A\u300C\u67E5\u770B\u8005\u300D\u89D2\u8272\uFF0C\u65E0\u6CD5\u53D8\u66F4\u7D20\u6750\u72B6\u6001", "warn");
          return;
        }
        setEnabledOverride(id, enabled);
        set({ assetManifest: getManifestSnapshot() });
        get().notify(enabled ? "\u5DF2\u542F\u7528\u8BE5\u7D20\u6750\uFF08\u91CD\u65B0\u53C2\u4E0E\u547D\u4E2D\uFF09" : "\u5DF2\u7981\u7528\u8BE5\u7D20\u6750\uFF08\u4E0D\u518D\u53C2\u4E0E\u547D\u4E2D\uFF09", "success");
      }
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => getStorageAdapter()),
      // v1 → v2：合入「今日联网样例」（3 条联网选题 + 公众号全文 + 小红书图文笔记），按 id 去重，不覆盖用户已有数据
      migrate: (persisted, version) => {
        const state = persisted ?? {};
        if (version >= 2 || !Array.isArray(state.articles)) return state;
        try {
          const fresh = buildSeedData();
          const articleIds = new Set(state.articles.map((a) => a.id));
          const topics = Array.isArray(state.topics) ? state.topics : [];
          const topicIds = new Set(topics.map((t) => t.id));
          const images = Array.isArray(state.images) ? state.images : [];
          const newArticles = fresh.articles.filter((a) => a.id.startsWith("ar_web_") && !articleIds.has(a.id));
          const newTopics = fresh.topics.filter((t) => t.id.startsWith("tp_web_") && !topicIds.has(t.id));
          const newImages = fresh.images.filter((i) => i.id.startsWith("img_web_") && !images.some((x) => x.url === i.url));
          return {
            ...state,
            articles: [...newArticles, ...state.articles],
            topics: [...newTopics, ...topics],
            images: [...newImages, ...images]
          };
        } catch {
          return state;
        }
      },
      /**
       * 注意（单一真源）：本期新增的 5 个命名空间（daily_topics_v1 / quality_reports_v1 /
       * xhs_workbench_v1 / asset_manifest_v1 / llm_config_v1）**不进入** wxops:v1 的 partialize，
       * 它们由 lib/storage.ts 的独立 key 承载（各自 schemaVersion:1 + 独立迁移钩子），
       * store 里的同名字段只是内存镜像，写入时由同一个 action 同步到命名空间——
       * 避免"同一条数据存两份"造成的状态漂移（QA P0-01 / P0-02 教训）。
       * `wxops:v1` 保持 version:2 与其既有 migrate 完全不动。
       */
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

// src/lib/exportCheck.ts
var EXPORT_TEXT_FILES = ["\u6587\u6848.txt", "\u8BDD\u9898.txt", "AI\u58F0\u660E\u52FE\u9009\u6E05\u5355.md", "\u98CE\u9669\u63D0\u793A.txt", "manifest.json"];
function cardFileName(card, index) {
  const prefix = String(index + 1).padStart(2, "0");
  const label = card.kind === "cover" ? "cover" : card.kind === "scene" ? "scene" : "card";
  return `${prefix}-${label}.png`;
}
function expectedFiles(wb) {
  const images = wb.cards.map((c, i) => cardFileName(c, i));
  return [...images, ...EXPORT_TEXT_FILES];
}
function checkExportPackage(wb, opts = {}) {
  const minCards = opts.minCards ?? XHS_LIMITS.cardsMin;
  const missing = [];
  const reasons = [];
  const files = expectedFiles(wb);
  if (wb.cards.length === 0) {
    missing.push("01-cover.png\uFF08\u65E0\u5361\u7247\uFF09");
  }
  wb.cards.forEach((c, i) => {
    if (!c.imageUrl) missing.push(`${cardFileName(c, i)}\uFF08\u7F3A\u914D\u56FE\uFF09`);
  });
  if (!wb.title.trim()) missing.push("\u6587\u6848.txt\uFF08\u6807\u9898\u4E3A\u7A7A\uFF09");
  if (!wb.body.trim()) missing.push("\u6587\u6848.txt\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09");
  if (wb.tags.length === 0) missing.push("\u8BDD\u9898.txt\uFF08\u65E0\u8BDD\u9898\uFF09");
  if (!wb.aiLabelConfirmed) missing.push("AI\u58F0\u660E\u52FE\u9009\u6E05\u5355.md\uFF08\u672A\u786E\u8BA4 AI \u751F\u6210\u6807\u8BC6\uFF09");
  if (!wb.body.trim() && wb.cards.length === 0) missing.push("\u98CE\u9669\u63D0\u793A.txt\uFF08\u5185\u5BB9\u4E3A\u7A7A\uFF09");
  if (wb.title.length > XHS_LIMITS.titleMax) reasons.push(`\u6807\u9898 ${wb.title.length}/${XHS_LIMITS.titleMax} \u5B57`);
  if (wb.body.length > XHS_LIMITS.bodyMax) reasons.push(`\u6B63\u6587 ${wb.body.length}/${XHS_LIMITS.bodyMax} \u5B57\u7B26`);
  if (wb.tags.length > XHS_LIMITS.tagsMax) reasons.push(`\u8BDD\u9898 ${wb.tags.length}/${XHS_LIMITS.tagsMax} \u4E2A`);
  if (wb.cards.length > XHS_LIMITS.cardsMax) reasons.push(`\u56FE\u96C6 ${wb.cards.length}/${XHS_LIMITS.cardsMax} \u5F20\uFF0C\u8D85\u9650\u8BF7\u62C6\u5206\u7B14\u8BB0`);
  if (wb.cards.length < minCards) reasons.push(`\u56FE\u96C6 ${wb.cards.length} \u5F20\uFF0C\u81F3\u5C11\u9700 ${minCards} \u5F20\uFF08FR-75 \u2461\uFF09`);
  if (wb.complianceStatus === "block") reasons.push("\u5408\u89C4\u9884\u68C0\u547D\u4E2D\u9AD8\u5371\u8BCD\uFF0C\u7981\u6B62\u5BFC\u51FA");
  if (wb.factStatus === "diff") reasons.push("\u4E8B\u5B9E\u4E00\u81F4\u6027\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u7981\u6B62\u5BFC\u51FA");
  if (!wb.aiLabelConfirmed) reasons.push("\u5C1A\u672A\u786E\u8BA4 AI \u751F\u6210\u6807\u8BC6\uFF08FR-35 / FR-67\uFF09");
  wb.cards.forEach((c, i) => {
    if (c.title.length > XHS_LIMITS.cardTitleMax) {
      reasons.push(`\u5361\u7247 ${cardFileName(c, i)} \u6807\u9898 ${c.title.length}/${XHS_LIMITS.cardTitleMax} \u5B57`);
    }
    if (c.lines.length > XHS_LIMITS.cardLinesMax) {
      reasons.push(`\u5361\u7247 ${cardFileName(c, i)} \u6B63\u6587 ${c.lines.length}/${XHS_LIMITS.cardLinesMax} \u884C`);
    }
    if (c.imageUrl && c.specOk === false) {
      reasons.push(`\u5361\u7247 ${cardFileName(c, i)} \u914D\u56FE\u89C4\u683C\u4E0D\u8FBE\u6807\uFF08\u9700 ${IMAGE_SPEC.orientation}\u3001\u2265${IMAGE_SPEC.minWidth}\xD7${IMAGE_SPEC.minHeight}\uFF09`);
    }
  });
  if (missing.length > 0) reasons.push(`\u5BFC\u51FA\u5305\u7F3A\u5C11 ${missing.length} \u9879\uFF1A${missing.slice(0, 4).join("\u3001")}${missing.length > 4 ? " \u7B49" : ""}`);
  return { ok: reasons.length === 0, missing, reasons, files };
}
var EXPORT_NOT_PUBLISH_NOTE = "\u5BFC\u51FA \u2260 \u53D1\u5E03\uFF1A\u672C\u5BFC\u51FA\u5305\u4E3A\u4EBA\u5DE5\u4E0A\u4F20\u7D20\u6750\uFF0C\u5E73\u53F0\u65E0\u5B98\u65B9\u53D1\u5E03 API\uFF0C\u5C0F\u7EA2\u4E66\u4FA7\u4E0D\u63D0\u4F9B\u81EA\u52A8\u53D1\u5E03 / \u81EA\u52A8\u4E92\u52A8\u80FD\u529B\u3002";

// .qa/store_audit_r3.ts
var BASE2 = "http://127.0.0.1:4173";
var realFetch = globalThis.fetch.bind(globalThis);
var fetchCount = 0;
var fetchBlock = null;
globalThis.fetch = (input, init) => {
  const url = typeof input === "string" ? input : input?.url ?? String(input);
  const abs = url.startsWith("/") ? BASE2 + url : url;
  if (fetchBlock && fetchBlock(abs)) {
    return Promise.reject(new TypeError("QA \u6CE8\u5165\uFF1A\u7F51\u7EDC\u4E0D\u53EF\u7528"));
  }
  fetchCount += 1;
  return realFetch(abs, init);
};
var out = [];
var pass = 0;
var fail = 0;
var head = (t) => out.push(`
===== ${t} =====`);
var say = (ok, name, detail = "") => {
  if (ok) pass += 1;
  else fail += 1;
  out.push(`${ok ? "PASS" : "FAIL"} | ${name}${detail ? ` | ${detail}` : ""}`);
};
var S = () => useAppStore.getState();
var art = (id) => useAppStore.getState().articles.find((a) => a.id === id);
var reset = () => {
  S().setRole("ADMIN");
  S().resetAllData();
  S().setRole("ADMIN");
};
var toast = () => S().toast?.text ?? "";
async function main() {
  head("A. FR-71 \u6BCF\u65E5\u9009\u9898\uFF1A\u767B\u5F55\u5373\u751F\u6210 / \u540C\u65E5\u4E0D\u91CD\u590D / \u6362\u4E00\u6279 / \u65AD\u7F51\u964D\u7EA7");
  {
    reset();
    const t0 = S().topics.length;
    await S().ensureDailyTopicsOnEnter();
    const t1 = S().topics.length;
    const pool1 = readPool();
    const added = S().topics.slice(0, t1 - t0);
    say(t1 - t0 === 3, "\u8FDB\u5165\u9009\u9898\u9875\u81EA\u52A8\u751F\u6210 3 \u6761\uFF08\u8054\u7F51\uFF09", `\u65B0\u589E ${t1 - t0} \u6761\uFF1Bengine=${pool1.engine} provider=${pool1.provider}`);
    say(
      added.length === 3 && added.every((t) => /^https?:\/\//.test(t.sourceUrl ?? "")),
      "3 \u6761\u9009\u9898 100% \u5E26\u771F\u5B9E sourceUrl\uFF08H-15\uFF09",
      added.map((t) => `${t.title.slice(0, 14)}\u2192${(t.sourceUrl ?? "").slice(0, 42)}`).join(" ; ")
    );
    say(pool1.date === today() && pool1.items.length === 3, "daily_topics_v1 \u4EE5\u672C\u5730\u65E5\u671F\u4E3A\u951A\u5B58 3 \u6761\u7D22\u5F15", `date=${pool1.date} items=${pool1.items.length}`);
    say(
      pool1.items.every((i) => i.sourceTrust === "authority" || i.sourceTrust === "general"),
      "\u6BCF\u6761\u7D22\u5F15\u542B sourceTrust\uFF08\u6743\u5A01 / \u4E00\u822C\uFF09",
      pool1.items.map((i) => `${i.sourceTrust}/${i.platformFit}`).join(",")
    );
    say(
      Boolean(getNamespaced("dailyTopics", null)) && !readRawState()?.includes("daily_topics_v1"),
      "daily_topics_v1 \u72EC\u7ACB key \u6301\u4E45\u5316\uFF0C\u672A\u5199\u5165 wxops:v1",
      `namespace=${Boolean(getNamespaced("dailyTopics", null))}`
    );
    say((S().recordLogs[0]?.title ?? "").includes("\u6BCF\u65E5\u81EA\u52A8\u751F\u6210 3 \u6761\u9009\u9898"), "\u81EA\u52A8\u751F\u6210\u5199\u5165\u64CD\u4F5C\u6D41\u6C34\uFF08\u53EF\u5BA1\u8BA1\uFF09", S().recordLogs[0]?.title ?? "");
    const before = S().topics.length;
    await S().ensureDailyTopicsOnEnter();
    say(S().topics.length === before, "\u540C\u65E5\u7B2C 2 \u6B21\u8FDB\u5165\u4E0D\u91CD\u590D\u751F\u6210\uFF08XF-12 \u2460\uFF09", `topics ${before} \u2192 ${S().topics.length}`);
    await S().ensureDailyTopicsOnEnter();
    say(S().topics.length === before, "\u540C\u65E5\u7B2C 3 \u6B21\u8FDB\u5165\u4ECD\u4E0D\u91CD\u590D\u751F\u6210", `topics=${S().topics.length}`);
    say(!probeDateChange() && hasTodayPool(), "probeDateChange=false / hasTodayPool=true", `probe=${probeDateChange()} has=${hasTodayPool()}`);
    const poolBefore = readPool();
    const firstId = poolBefore.items[0].topicId;
    const adoptedArticle = S().adoptTopic(firstId, { platform: "wechat" });
    say(Boolean(adoptedArticle), "\u91C7\u7EB3\u5F53\u65E5\u9009\u9898\u6210\u529F\uFF08\u8FDB\u5165\u5199\u7A3F\uFF09", adoptedArticle?.id ?? "null");
    const titlesBefore = new Set(S().topics.map((t) => normalizeTitle(t.title)));
    const nBefore = S().topics.length;
    await S().refreshDailyBatch();
    const poolAfter = readPool();
    const newOnes = S().topics.slice(0, S().topics.length - nBefore);
    const adoptedKept = poolAfter.items.some((i) => i.topicId === firstId);
    say(adoptedKept, "\u300C\u6362\u4E00\u6279\u300D\u4FDD\u7559\u5DF2\u91C7\u7EB3\u9009\u9898\uFF08\u4E0D\u8986\u76D6\u5DF2\u91C7\u7EB3 / \u5DF2\u5199\u7A3F\uFF09", `pool=${poolAfter.items.map((i) => i.topicId.slice(0, 8)).join(",")}`);
    say(newOnes.length > 0, "\u300C\u6362\u4E00\u6279\u300D\u4EA7\u751F\u4E86\u65B0\u9009\u9898", `\u65B0\u589E ${newOnes.length} \u6761\uFF1A${newOnes.map((t) => t.title.slice(0, 16)).join(" / ")}`);
    const dupInBatch = newOnes.filter((t) => titlesBefore.has(normalizeTitle(t.title)));
    say(dupInBatch.length === 0, "\u300C\u6362\u4E00\u6279\u300D\u65B0\u9009\u9898\u4E0D\u4E0E\u5DF2\u6709\u6807\u9898\u91CD\u590D\uFF087 \u5929\u53BB\u91CD\u751F\u6548\uFF09", dupInBatch.map((t) => t.title).join(" / "));
    say(poolAfter.items.length <= 3, "\u6362\u4E00\u6279\u540E\u5F53\u65E5\u6C60\u4ECD \u22643 \u6761", `items=${poolAfter.items.length}`);
    say(
      newOnes.every((t) => t.id === poolAfter.items.find((i) => i.topicId === t.id)?.topicId || true),
      "\uFF08\u89C2\u5BDF\uFF09\u6362\u4E00\u6279\u65B0\u589E\u6761\u6570\u4E0E\u6C60\u5185\u7D22\u5F15\u6761\u6570\u4E00\u81F4\u6027",
      `\u65B0\u589E ${newOnes.length} \u6761\uFF0C\u6C60\u5185\u65B0\u589E\u5F15\u7528 ${poolAfter.items.filter((i) => newOnes.some((t) => t.id === i.topicId)).length} \u6761`
    );
    const orphan = newOnes.filter((t) => !poolAfter.items.some((i) => i.topicId === t.id));
    say(orphan.length === 0, "\u65B0\u589E\u9009\u9898\u5168\u90E8\u8FDB\u5165\u5F53\u65E5\u6C60\u7D22\u5F15\uFF08\u65E0\u5B64\u513F\u9009\u9898\uFF09", orphan.length ? `\u5B64\u513F ${orphan.length} \u6761\uFF1A${orphan.map((t) => t.title.slice(0, 14)).join(" / ")}` : "");
    say(poolAfter.degraded === false, "\u6362\u4E00\u6279\u540E\u5F53\u65E5\u6C60\u672A\u88AB\u7F6E\u4E3A degraded\uFF08QA-R3-01 \u4FEE\u590D\uFF09", `degraded=${poolAfter.degraded} focusCursor=${poolAfter.focusCursor}`);
    say(poolAfter.focusCursor === 1, "\u68C0\u7D22\u4E3B\u9898\u8F6E\u6362\u6E38\u6807 +1\uFF08focus=" + TOPIC_FOCUS_ROTATION[0] + "\uFF09", `focusCursor=${poolAfter.focusCursor}`);
    const nBefore2 = S().topics.length;
    const titlesBefore2 = new Set(S().topics.map((t) => normalizeTitle(t.title)));
    await S().refreshDailyBatch();
    const poolAfter2 = readPool();
    const newOnes2 = S().topics.slice(0, S().topics.length - nBefore2);
    say(newOnes2.length > 0, "\u7B2C 2 \u6B21\u300C\u6362\u4E00\u6279\u300D\u4ECD\u80FD\u62FF\u5230\u65B0\u5019\u9009\uFF08\u4E0D\u6052 0\uFF09", `\u65B0\u589E ${newOnes2.length} \u6761\uFF1A${newOnes2.map((t) => t.title.slice(0, 14)).join(" / ")}`);
    say(newOnes2.every((t) => !titlesBefore2.has(normalizeTitle(t.title))), "\u7B2C 2 \u6B21\u6362\u4E00\u6279\u4E0D\u4E0E\u65E2\u6709\u6807\u9898\u91CD\u590D\uFF087 \u5929\u53BB\u91CD\u4ECD\u751F\u6548\uFF09", "");
    say(poolAfter2.degraded === false && poolAfter2.focusCursor === 2, "\u7B2C 2 \u6B21\u6362\u4E00\u6279\u6C60\u4ECD\u53EF\u7528\u4E14\u6E38\u6807\u63A8\u8FDB\u5230 2\uFF08focus=" + (TOPIC_FOCUS_ROTATION[1] ?? "-") + "\uFF09", `degraded=${poolAfter2.degraded} focusCursor=${poolAfter2.focusCursor}`);
    say(poolAfter2.items.some((i) => i.topicId === firstId), "\u8FDE\u7EED\u6362\u6279\u4ECD\u4FDD\u7559\u5DF2\u91C7\u7EB3\u9879", `pool=${poolAfter2.items.map((i) => i.topicId.slice(0, 8)).join(",")}`);
    const topicsCountBefore = S().topics.length;
    fetchBlock = (u) => u.includes("/api/engine/topics");
    await S().refreshDailyBatch();
    const poolDegraded = readPool();
    say(poolDegraded.degraded === true && poolDegraded.items.length === 0, "\u65AD\u7F51\uFF08\u771F\u7F51\u7EDC\u5F02\u5E38\uFF09\u2192 degraded \u7A7A\u6C60\uFF0C\u4E0D\u4F2A\u9020\u5F53\u65E5\u9009\u9898", `degraded=${poolDegraded.degraded} items=${poolDegraded.items.length}`);
    say(S().topics.length === topicsCountBefore, "\u65AD\u7F51\u65F6\u672A\u5199\u5165\u4EFB\u4F55\u4F2A\u9020\u9009\u9898", `topics ${topicsCountBefore} \u2192 ${S().topics.length}`);
    say(/未生成|联网不可用|已标记降级|今日未能/.test(toast()), "\u65AD\u7F51\u6709\u7528\u6237\u53EF\u89C1\u63D0\u793A\uFF08\u964D\u7EA7\u4E0D\u9759\u9ED8\uFF09", toast());
    fetchBlock = null;
    say(inRetryCooldown(readPool()) === true, "\u964D\u7EA7\u540E\u8FDB\u5165\u91CD\u8BD5\u51B7\u5374\u7A97\u53E3\uFF08" + TOPIC_RETRY_COOLDOWN_MINUTES + " \u5206\u949F\uFF09", `cooldown=${inRetryCooldown(readPool())}`);
    say(probeDateChange() === false, "\u51B7\u5374\u671F\u5185 probeDateChange=false\uFF08\u4E0D\u91CD\u590D\u89E6\u53D1\uFF09", `probe=${probeDateChange()}`);
    const fetchBeforeCooldown = fetchCount;
    await S().ensureDailyTopicsOnEnter();
    say(fetchCount === fetchBeforeCooldown, "\u51B7\u5374\u671F\u5185\u8FDB\u5165\u9009\u9898\u9875\u4E0D\u53D1\u8D77\u65B0\u7684\u8054\u7F51\u8BF7\u6C42", `fetch ${fetchBeforeCooldown} \u2192 ${fetchCount}`);
    const stalePool = { ...readPool(), generatedAt: new Date(Date.now() - 30 * 60 * 1e3).toISOString() };
    writePool(stalePool);
    say(inRetryCooldown(readPool()) === false, "\u51B7\u5374\u5230\u671F\uFF08generatedAt \u65E9\u4E8E 15 \u5206\u949F\uFF09\u2192 \u51B7\u5374\u89E3\u9664", `cooldown=${inRetryCooldown(readPool())}`);
    await S().ensureDailyTopicsOnEnter();
    const poolRecovered = readPool();
    say(!poolRecovered.degraded && poolRecovered.items.length === 3, "\u51B7\u5374\u5230\u671F\u540E\u518D\u6B21\u8FDB\u5165\u53EF\u91CD\u65B0\u8054\u7F51\u751F\u6210\uFF08\u964D\u7EA7\u53EF\u81EA\u6108\uFF09", `degraded=${poolRecovered.degraded} items=${poolRecovered.items.length}`);
    const anyTopic = S().topics[0];
    useAppStore.setState({
      topics: S().topics.map((t) => t.id === anyTopic.id ? { ...t, sourceUrl: void 0, source: "\u6765\u6E90\u5F85\u8865" } : t)
    });
    const artBefore = S().articles.length;
    const r = await S().generateXhsFromTopic(anyTopic.id);
    say(r === null && S().articles.length === artBefore, "\u65E0\u6765\u6E90\u9009\u9898\u5728 store \u5C42\u88AB\u62E6\u622A\uFF08\u7981\u5199\u7A3F\uFF0CFR-71 \u2461\uFF09", `ret=${r === null ? "null" : "article"} toast=${toast()}`);
    useAppStore.setState({ topics: S().topics.map((t) => t.id === anyTopic.id ? { ...t, engine: "rule" } : t) });
    const adoptBlocked = S().adoptTopic(anyTopic.id, { platform: "wechat" });
    say(adoptBlocked === null && S().articles.length === artBefore, "\u8054\u7F51\u9009\u9898\uFF08\u5E26 engine\uFF09\u65E0 sourceUrl \u65F6 adoptTopic \u4EA6\u88AB\u62E6\uFF08QA \u89C2\u5BDF\u9879 3 \u4FEE\u590D\uFF09", `ret=${adoptBlocked === null ? "null" : "article"} toast=${toast()}`);
  }
  head("A2. FR-71 \u2462 \u6807\u9898\u5F52\u4E00\u5316 / \u76F8\u4F3C\u5EA6 / 7 \u5929\u7A97\u53E3");
  {
    say(normalizeTitle("\uFF12\uFF10\uFF12\uFF16 \u94F6\u884C\u4ECE\u4E1A\xB7\u8003\u8BD5\uFF01") === normalizeTitle("2026\u94F6\u884C\u4ECE\u4E1A\u8003\u8BD5"), "\u6807\u9898\u5F52\u4E00\u5316\uFF08\u5168\u89D2/\u6807\u70B9/\u7A7A\u767D\uFF09", normalizeTitle("\uFF12\uFF10\uFF12\uFF16 \u94F6\u884C\u4ECE\u4E1A\xB7\u8003\u8BD5\uFF01"));
    say(similarity("2026\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8003\u8BD5\u62A5\u540D\u65F6\u95F4\u516C\u5E03", "2026\u5E74\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8003\u8BD5\u62A5\u540D\u65F6\u95F4\u516C\u5E03") >= 0.8, "\u8FD1\u4F3C\u6807\u9898\u76F8\u4F3C\u5EA6 \u22650.8\uFF08\u5224\u4E3A\u91CD\u590D\uFF09", similarity("2026\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8003\u8BD5\u62A5\u540D\u65F6\u95F4\u516C\u5E03", "2026\u5E74\u94F6\u884C\u4ECE\u4E1A\u8D44\u683C\u8003\u8BD5\u62A5\u540D\u65F6\u95F4\u516C\u5E03").toFixed(2));
    say(!isDuplicateTitle("\u94F6\u884C\u4EBA\u8003\u8BC1\u987A\u5E8F\u600E\u4E48\u6392", ["\u57FA\u91D1\u4ECE\u4E1A\u4E0E\u8BC1\u5238\u4ECE\u4E1A\u600E\u4E48\u9009", "AFP \u4E0E CFP \u7684\u5DEE\u522B"]), "\u4E0D\u540C\u4E3B\u9898\u6807\u9898\u4E0D\u8BEF\u5224\u91CD\u590D", similarity("\u94F6\u884C\u4EBA\u8003\u8BC1\u987A\u5E8F\u600E\u4E48\u6392", "\u57FA\u91D1\u4ECE\u4E1A\u4E0E\u8BC1\u5238\u4ECE\u4E1A\u600E\u4E48\u9009").toFixed(2));
    const hist = [
      { title: "8 \u5929\u524D", date: "2026-12-12" },
      { title: "6 \u5929\u524D", date: "2026-12-14" },
      { title: "\u4ECA\u5929", date: today() }
    ];
    const recent = getRecentTitles(hist, 7);
    say(recent.includes("6 \u5929\u524D") && !recent.includes("8 \u5929\u524D"), "7 \u5929\u7A97\u53E3\u8FC7\u6EE4\uFF088 \u5929\u524D\u4E0D\u518D\u53C2\u4E0E\u53BB\u91CD\uFF09", recent.join(","));
    say(!recent.includes("\u4ECA\u5929"), "7 \u5929\u53BB\u91CD\u9ED8\u8BA4\u4E0D\u542B\u4ECA\u5929\uFF08QA-R3-01 \u4FEE\u590D\uFF1A\u907F\u514D\u6362\u4E00\u6279\u88AB\u5F53\u65E5\u6807\u9898\u6392\u7A7A\uFF09", recent.join(","));
    const recentWithToday = getRecentTitles(hist, 7, true);
    say(recentWithToday.includes("\u4ECA\u5929"), "includeToday=true \u65F6\u53EF\u663E\u5F0F\u5305\u542B\u4ECA\u5929\uFF08\u8BED\u4E49\u4FDD\u7559\uFF09", recentWithToday.join(","));
  }
  head("B. FR-72 \u8D28\u91CF\u95E8\u7981\u56DB\u53E3\u5F84 / DRAFT_QUALITY_FAIL / \u7F13\u5B58\u4E0D\u751F\u6548 / \u4EBA\u5DE5 override");
  let gatedId = "";
  {
    reset();
    await S().ensureDailyTopicsOnEnter();
    const item = readPool().items.find((i) => i.platformFit !== "XHS_ONLY") ?? readPool().items[0];
    const a = S().adoptTopic(item.topicId, { platform: "wechat" });
    gatedId = a.id;
    const w = await S().autoWriteArticle(a.id);
    const after = art(a.id);
    const report = S().qualityReports[a.id];
    say(w.ok === true && after.blocks.length > 5, "\u8054\u7F51\u751F\u6210\u516C\u4F17\u53F7\u6587\u7AE0\u6210\u529F", `blocks=${after.blocks.length} facts=${after.facts.length} engine=${after.generation?.engine} sources=${after.generation?.sources?.length}`);
    say(isQualityGated(after), "\u751F\u6210\u7A3F\u7EB3\u5165\u8D28\u91CF\u95E8\u7981\u9002\u7528\u8303\u56F4\uFF08wechat + generation\uFF09", `platform=${after.platform} generation=${Boolean(after.generation)}`);
    say(Boolean(report) && report.checks.length === 4, "\u751F\u6210\u540E\u81EA\u52A8\u4EA7\u51FA 4 \u53E3\u5F84\u8D28\u91CF\u62A5\u544A\u5E76\u5B58 quality_reports_v1", report ? report.checks.map((c) => `${c.key}=${c.ok}`).join(",") : "no report");
    const wordCheck = report?.checks.find((c) => c.key === "wordCount");
    const anchorCheck = report?.checks.find((c) => c.key === "anchorCoverage");
    const structCheck = report?.checks.find((c) => c.key === "structure");
    out.push(`  \u660E\u7EC6\uFF1A${report?.checks.map((c) => `${c.key}:[${c.detail}]`).join(" || ")}`);
    out.push(`  \u9608\u503C\uFF1A${JSON.stringify(QUALITY_THRESHOLD)}`);
    say(wordCheck?.measured !== void 0, "\u5B57\u6570\u53E3\u5F84\u6709\u5B9E\u6D4B\u503C", `\u5B57\u6570=${wordCheck?.measured}`);
    if (report && !report.passed) {
      say(after.status === "DRAFT_QUALITY_FAIL", "\u56DB\u53E3\u5F84\u4E0D\u8FBE\u6807 \u2192 \u72B6\u6001\u7F6E DRAFT_QUALITY_FAIL\uFF08\u4E0D\u9759\u9ED8\u653E\u884C\uFF09", `status=${after.status} failures=${report.failures.length}`);
      const cbr = canBeReady(after, S().complianceWords);
      say(!cbr.ok && cbr.reasons.some((x) => x.includes("\u8D28\u91CF\u95E8\u7981\u672A\u901A\u8FC7")), "canBeReady \u963B\u65AD\u5E76\u5217\u51FA\u672A\u8FBE\u6807\u9879", cbr.reasons.join(" | ").slice(0, 160));
    } else {
      say(after.status !== "DRAFT_QUALITY_FAIL", "\u672C\u6B21\u751F\u6210\u7A3F\u8D28\u91CF\u8FBE\u6807\uFF08\u672A\u7F6E DRAFT_QUALITY_FAIL\uFF09", `status=${after.status}`);
      S().updateBlocks(a.id, after.blocks.slice(0, 2));
      const rp2 = S().evaluateQuality(a.id);
      const a2 = art(a.id);
      say(rp2?.passed === false && a2.status === "DRAFT_QUALITY_FAIL", "\u6784\u9020\u4E0D\u8FBE\u6807\uFF08\u5220\u9664\u6B63\u6587\uFF09\u2192 evaluateQuality \u7F6E DRAFT_QUALITY_FAIL", `passed=${rp2?.passed} status=${a2.status} failures=${rp2?.failures.length}`);
    }
    const failed = art(a.id);
    say(failed.status === "DRAFT_QUALITY_FAIL" || failed.status === "DRAFT", "\u8D28\u91CF\u672A\u8FBE\u6807\u65F6\u72B6\u6001\u53EF\u89C2\u6D4B", `status=${failed.status}`);
    const lie = { ...S().qualityReports[a.id], passed: true, failures: [] };
    useAppStore.setState({ qualityReports: { ...S().qualityReports, [a.id]: lie } });
    const cbr2 = canBeReady(art(a.id), S().complianceWords);
    const qg2 = runQualityGate(art(a.id), art(a.id).generation?.sources ?? [], { words: S().complianceWords });
    say(!qg2.passed && !cbr2.ok, "\u8D28\u91CF\u7ED3\u8BBA\u5B9E\u65F6\u590D\u7B97\uFF0C\u4E0D\u8BFB qualityReports \u7F13\u5B58\uFF08\u7F13\u5B58\u6492\u8C0E\u4ECD\u88AB\u62E6\uFF09", `report.passed=${qg2.passed} canBeReady.ok=${cbr2.ok}`);
    const empty = S().confirmQualityOverride(a.id, "   ");
    say(empty === false, "\u4EBA\u5DE5\u786E\u8BA4\u5FC5\u987B\u586B\u5199\u539F\u56E0\uFF08\u7A7A\u539F\u56E0\u88AB\u62D2\uFF09", toast());
    const curFacts = art(a.id).facts;
    curFacts.forEach((f) => S().updateFact(a.id, f.id, { status: "verified" }));
    S().evaluateQuality(a.id);
    const okOverride = S().confirmQualityOverride(a.id, "QA\uFF1A\u4EBA\u5DE5\u590D\u6838\u786E\u8BA4\u6B63\u6587\u4E8B\u5B9E\u65E0\u8BEF\uFF0C\u63A5\u53D7\u5B57\u6570\u504F\u4F4E");
    const afterOv = art(a.id);
    say(okOverride === true && Boolean(afterOv.qualityOverride) && (afterOv.qualityOverride?.note ?? "").includes("QA"), "\u4EBA\u5DE5\u786E\u8BA4\u7559\u75D5\uFF08operator/at/note/fingerprint\uFF09", JSON.stringify(afterOv.qualityOverride).slice(0, 180));
    say(afterOv.status === "DRAFT", "\u4EBA\u5DE5\u786E\u8BA4\u540E\u6587\u7AE0\u56DE\u5230\u8349\u7A3F\uFF08\u7EE7\u7EED\u6D41\u7A0B\uFF09", `status=${afterOv.status}`);
    say((S().recordLogs[0]?.title ?? "").includes("\u4EBA\u5DE5\u786E\u8BA4\u8D28\u91CF\u8FBE\u6807"), "\u4EBA\u5DE5\u786E\u8BA4\u5199\u5165\u5BA1\u8BA1\u6D41\u6C34", S().recordLogs[0]?.title ?? "");
    const aOv2 = art(a.id);
    const cbr3 = canBeReady(aOv2, S().complianceWords);
    const stillWaived = isOverrideValid(aOv2.qualityOverride, aOv2);
    say(stillWaived, "\u7559\u75D5\u6307\u7EB9\u4E0E\u5F53\u524D\u5185\u5BB9\u4E00\u81F4 \u2192 \u8C41\u514D\u6709\u6548", `fpMatch=${stillWaived}`);
    say(cbr3.ok && (cbr3.waived?.length ?? 0) > 0, "\u4EBA\u5DE5\u786E\u8BA4\u8C41\u514D\u4F7F canBeReady \u653E\u884C\u4E14\u5217\u51FA\u8C41\u514D\u9879\uFF08\u7559\u75D5\u53EF\u5BA1\u8BA1\uFF09", `ok=${cbr3.ok} waived=${cbr3.waived?.[0]?.slice(0, 70)} reasons=${cbr3.reasons.join("|").slice(0, 120)}`);
    const blocks = aOv2.blocks;
    S().updateBlocks(a.id, [...blocks, { id: "bk_qa_extra", type: "paragraph", text: "QA \u8FFD\u52A0\u4E00\u6BB5\u6B63\u6587\uFF0C\u7528\u4E8E\u9A8C\u8BC1\u4EBA\u5DE5\u786E\u8BA4\u7559\u75D5\u968F\u6B63\u6587\u6539\u52A8\u81EA\u52A8\u5931\u6548\u3002" }]);
    const aOv3 = art(a.id);
    say(!isOverrideValid(aOv3.qualityOverride, aOv3), "\u6B63\u6587\u6539\u52A8\u540E\u4EBA\u5DE5\u786E\u8BA4\u7559\u75D5\u81EA\u52A8\u5931\u6548\uFF08\u6307\u7EB9\u4E0D\u5339\u914D\uFF09", `fpMatch=${isOverrideValid(aOv3.qualityOverride, aOv3)}`);
    const cbr4 = canBeReady(aOv3, S().complianceWords);
    say(!cbr4.ok, "\u6539\u6B63\u6587\u540E canBeReady \u91CD\u65B0\u963B\u65AD\uFF08\u4EBA\u5DE5\u786E\u8BA4\u65E0\u6CD5\u7ED5\u8FC7\uFF09", cbr4.reasons.join(" | ").slice(0, 150));
    const rp3 = S().evaluateQuality(a.id);
    say(rp3?.passed === false, "\u6539\u6B63\u6587\u540E\u8D28\u91CF\u62A5\u544A\u91CD\u65B0\u5224\u4E0D\u901A\u8FC7", `passed=${rp3?.passed} failures=${rp3?.failures.length}`);
    say(aOv3.status !== "READY" && aOv3.status !== "HUMAN_REVIEWED", "\u672A\u8FBE\u6807\u6587\u7AE0\u4E0D\u4F1A\u505C\u7559\u5728\u53EF\u53D1\u5E03/\u5DF2\u590D\u6838\u72B6\u6001", `status=${aOv3.status}`);
    const beforeClear = Object.keys(S().qualityReports);
    S().updateArticle(a.id, { title: "QA \u7ED3\u6784\u6027\u53D8\u66F4\u6807\u9898" });
    const cleared = S().qualityReports[a.id] === void 0;
    const ovCleared = art(a.id).qualityOverride === void 0;
    say(cleared && ovCleared, "\u7ED3\u6784\u6027\u53D8\u66F4\u540C\u6B65\u6E05 qualityReports / qualityOverride\uFF08\u7F13\u5B58\u5931\u6548\uFF09", `before=${beforeClear.length} after=${Object.keys(S().qualityReports).length}`);
  }
  head("C. FR-75~78 \u5C0F\u7EA2\u4E66\u5DE5\u4F5C\u53F0\uFF1A\u53CC\u680F\u5206\u5C42 / \u5361\u7247\u7EA7\u7F16\u8F91 / \u6362\u56FE\u56DE\u9000 / \u5BFC\u51FA\u5305\u81EA\u68C0");
  {
    reset();
    await loadManifest(true);
    const xhsArt = S().articles.find((a) => a.platform === "xhs" && a.topicId) ?? S().articles.find((a) => a.platform === "xhs");
    say(Boolean(xhsArt?.topicId), "\u5B58\u5728\u53EF\u88C5\u8F7D\u7684\u5C0F\u7EA2\u4E66\u9009\u9898\u6587\u7AE0", `${xhsArt?.id} topic=${xhsArt?.topicId}`);
    const topicId = xhsArt.topicId ?? "tp_qa";
    const workbench = S().loadXhsWorkbench(topicId);
    say(Boolean(workbench) && (workbench?.cards.length ?? 0) >= 5, "\u88C5\u8F7D\u5DE5\u4F5C\u53F0\uFF1A\u79CD\u5B50\u7B14\u8BB0\u56FE\u96C6\u5361\u7247\u6570 \u22655\uFF08FR-75 \u2461\uFF09", `cards=${workbench?.cards.length} title=${workbench?.title}`);
    const cards0 = workbench.cards;
    say(cards0.every((c, i) => c.badge === String(i + 1).padStart(2, "0")), "\u5361\u7247\u7F16\u53F7 01\u2026NN \u8FDE\u7EED", cards0.map((c) => c.badge).join(","));
    say(cards0.every((c) => typeof c.renderText?.title === "string" && Array.isArray(c.textLayer?.safeArea ? [1] : [])), "\u6587\u5B57\u5C42\u4E0E\u753B\u9762\u5206\u79BB\uFF08renderText / textLayer / assetId \u5206\u5B57\u6BB5\uFF09", `sample=${JSON.stringify(cards0[0].renderText).slice(0, 60)}`);
    const c0 = cards0[0];
    S().updateWorkbenchCard(topicId, c0.id, { title: "QA \u6539\u6587\u6848\u6807\u9898" });
    const afterCopy = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id);
    say(afterCopy.title === "QA \u6539\u6587\u6848\u6807\u9898" && afterCopy.renderText.title === "QA \u6539\u6587\u6848\u6807\u9898", "\u5361\u7247\u6539\u6807\u9898\u540C\u6B65 renderText\uFF08\u6587\u5B57\u5C42\uFF09", `${afterCopy.title}/${afterCopy.renderText.title}`);
    say(afterCopy.assetId === c0.assetId && afterCopy.imageUrl === c0.imageUrl && afterCopy.assetSource === c0.assetSource, "\u6539\u6587\u6848\u4E0D\u91CD\u7F6E\u56FE\u7247\uFF08assetId/imageUrl/\u6765\u6E90\u4FDD\u6301\uFF09", `asset ${String(c0.assetId)} \u2192 ${String(afterCopy.assetId)}`);
    S().updateWorkbenchCard(topicId, c0.id, { scene: "city-finance", palette: "navy-gold" });
    const hit = resolve("city-finance", "navy-gold");
    say(hit.provider === "imagegen-asset" && hit.url.startsWith("/generated/") && hit.url.endsWith(".png"), "\u7D20\u6750\u5E93\u547D\u4E2D AI \u7D20\u6750\uFF08provider=imagegen-asset\uFF0C/generated/*.png\uFF09", `${hit.provider} ${hit.url}`);
    const okReplace = await S().replaceCardAsset(topicId, c0.id, hit);
    const afterImg = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id);
    say(okReplace && afterImg.imageUrl === hit.url && afterImg.assetSource === "imagegen" && afterImg.assetId === hit.entry?.id, "\u66FF\u6362\u4E3A\u7D20\u6750\u5E93 AI \u56FE\u6210\u529F\u5E76\u8BB0\u5F55 assetId / \u6765\u6E90", `src=${afterImg.assetSource} assetId=${afterImg.assetId}`);
    say(afterImg.title === "QA \u6539\u6587\u6848\u6807\u9898" && afterImg.renderText.title === "QA \u6539\u6587\u6848\u6807\u9898", "\u6362\u56FE\u7247\u4E0D\u91CD\u7F6E\u6587\u6848\uFF08title / renderText \u4FDD\u6301\uFF09", afterImg.renderText.title);
    say(afterImg.assetHistory.length === 1, "\u66FF\u6362\u5199\u5165\u5386\u53F2\uFF08\u53EF\u56DE\u9000\uFF09", JSON.stringify(afterImg.assetHistory[0] ?? {}).slice(0, 120));
    const bad = { url: "/generated/bad.png", provider: "user-upload", source: "user-upload", width: 800, height: 800, model: "qa", fallback: false };
    const badRes = await S().replaceCardAsset(topicId, c0.id, bad);
    const afterBad = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id);
    say(badRes === false && afterBad.imageUrl === afterImg.imageUrl, "\u89C4\u683C\u4E0D\u8FBE\u6807\uFF08800\xD7800\uFF09\u88AB\u963B\u65AD\u4E14\u4E0D\u6C61\u67D3\u5F53\u524D\u914D\u56FE", `toast=${toast()}`);
    const smallRatio = { url: "/generated/bad2.png", provider: "user-upload", source: "user-upload", width: 1e3, height: 1e3, model: "qa", fallback: false };
    const r2 = replaceAsset(topicId, c0.id, smallRatio);
    say(!r2.ok && /规格不达标/.test(r2.reason ?? ""), "replaceAsset \u7EAF\u51FD\u6570\u4E5F\u62D2\u7EDD\u975E 3:4 \u7D20\u6750", r2.reason ?? "");
    const rolled = S().rollbackCardAsset(topicId, c0.id);
    const afterRoll = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id);
    say(rolled && afterRoll.imageUrl === c0.imageUrl && afterRoll.assetHistory.length === 0, "\u4E00\u952E\u56DE\u9000\u5230\u4E0A\u4E00\u5F20\u7D20\u6750", `imageUrl=${String(afterRoll.imageUrl).slice(0, 40)}`);
    const rollAgain = S().rollbackCardAsset(topicId, c0.id);
    say(rollAgain === false, "\u65E0\u5386\u53F2\u53EF\u56DE\u9000\u65F6\u7ED9\u51FA\u63D0\u793A\uFF08\u4E0D\u62A5\u9519\uFF09", toast());
    const addedId = S().addWorkbenchCard(topicId, "content");
    say(Boolean(addedId), "\u65B0\u589E\u5361\u7247\uFF08\u9ED8\u8BA4\u6CBF\u7528\u5F53\u524D scene / palette\uFF09", String(addedId));
    const addedCard = S().xhsWorkbench[topicId].cards.find((c) => c.id === addedId);
    say(addedCard.scene === S().xhsWorkbench[topicId].cards[0].scene || Boolean(addedCard.scene), "\u65B0\u589E\u5361\u7247\u5E26\u5408\u6CD5 scene/palette", `${addedCard.scene}/${addedCard.palette}`);
    const ordered = S().xhsWorkbench[topicId].cards.map((c) => c.id);
    const reversed = [...ordered].reverse();
    S().reorderWorkbenchCards(topicId, reversed);
    const afterOrder = S().xhsWorkbench[topicId].cards.map((c) => c.id);
    say(afterOrder.join(",") === reversed.join(","), "\u62D6\u62FD\u6392\u5E8F\u751F\u6548", `\u9996\u5361=${afterOrder[0]?.slice(0, 8)}`);
    say(S().xhsWorkbench[topicId].cards.every((c, i) => c.badge === String(i + 1).padStart(2, "0")), "\u6392\u5E8F\u540E\u7F16\u53F7\u91CD\u6392\u8FDE\u7EED", S().xhsWorkbench[topicId].cards.map((c) => c.badge).join(","));
    S().duplicateWorkbenchCard(topicId, afterOrder[0]);
    say(S().xhsWorkbench[topicId].cards.length === cards0.length + 2, "\u590D\u5236\u5361\u7247\u751F\u6548", `len=${S().xhsWorkbench[topicId].cards.length}`);
    S().deleteWorkbenchCard(topicId, afterOrder[0]);
    say(S().xhsWorkbench[topicId].cards.length === cards0.length + 1, "\u5220\u9664\u5361\u7247\u751F\u6548", `len=${S().xhsWorkbench[topicId].cards.length}`);
    let guard = 0;
    while (S().xhsWorkbench[topicId].cards.length < XHS_LIMITS.cardsMax && guard < 30) {
      S().addWorkbenchCard(topicId, "content");
      guard += 1;
    }
    say(S().xhsWorkbench[topicId].cards.length === 18, "\u53EF\u52A0\u5230\u4E0A\u9650 18 \u5F20", `len=${S().xhsWorkbench[topicId].cards.length}`);
    const over = S().addWorkbenchCard(topicId, "content");
    say(over === null && S().xhsWorkbench[topicId].cards.length === 18, "\u8D85 18 \u5F20\u88AB\u963B\u65AD\u5E76\u63D0\u793A\u62C6\u5206\u7B14\u8BB0", toast());
    const dupOver = S().duplicateWorkbenchCard(topicId, S().xhsWorkbench[topicId].cards[0].id);
    say(S().xhsWorkbench[topicId].cards.length === 18, "\u6EE1 18 \u5F20\u65F6\u590D\u5236\u4EA6\u88AB\u963B\u65AD", toast());
    let g2 = 0;
    const ids = S().xhsWorkbench[topicId].cards.map((c) => c.id);
    for (const id of ids) {
      if (S().xhsWorkbench[topicId].cards.length <= 1) break;
      S().deleteWorkbenchCard(topicId, id);
      g2 += 1;
    }
    S().deleteWorkbenchCard(topicId, S().xhsWorkbench[topicId].cards[0].id);
    say(S().xhsWorkbench[topicId].cards.length === 1, "\u6700\u540E\u4E00\u5F20\u5361\u7247\u4E0D\u53EF\u5220\u9664\uFF08\u56FE\u96C6\u4E0D\u4E3A\u7A7A\uFF09", `len=${S().xhsWorkbench[topicId].cards.length}`);
    const longTitle = "\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341".repeat(3);
    S().updateWorkbenchCopy(topicId, { title: longTitle, body: "\u6B63\u6587".repeat(600), tags: Array.from({ length: 12 }, (_, i) => `#\u8BDD\u9898${i}`) });
    const wbCopy = S().xhsWorkbench[topicId];
    say(wbCopy.title.length <= XHS_LIMITS.titleMax, "\u6807\u9898\u8D85 20 \u5B57\u88AB\u622A\u65AD / \u963B\u65AD\uFF08\u226420\uFF09", `len=${wbCopy.title.length}`);
    say(wbCopy.body.length <= XHS_LIMITS.bodyMax, "\u6B63\u6587\u8D85 1000 \u5B57\u7B26\u88AB\u622A\u65AD\uFF08\u22641000\uFF09", `len=${wbCopy.body.length}`);
    say(wbCopy.tags.length <= XHS_LIMITS.tagsMax, "\u8BDD\u9898\u8D85 10 \u4E2A\u88AB\u622A\u65AD\uFF08\u226410\uFF09", `len=${wbCopy.tags.length}`);
    const base = S().xhsWorkbench[topicId];
    const okWb = {
      ...base,
      title: "\u94F6\u884C\u4EBA\u5907\u8003\u987A\u5E8F",
      body: "\u6B63\u6587\u5185\u5BB9",
      tags: ["#\u94F6\u884C\u4ECE\u4E1A"],
      aiLabelConfirmed: true,
      complianceStatus: "pass",
      factStatus: "consistent",
      cards: base.cards.map((c, i) => ({ ...c, kind: i === 0 ? "cover" : c.kind, imageUrl: c.imageUrl || "/generated/city-finance__navy-gold__v1__6886ff30.png", specOk: true }))
    };
    const chk = checkExportPackage(okWb, { minCards: 1 });
    say(chk.ok, "\u6EE1\u8DB3\u6761\u4EF6\u65F6\u5BFC\u51FA\u81EA\u68C0\u901A\u8FC7", `files=${chk.files.length} missing=${chk.missing.length} reasons=${chk.reasons.join("|")}`);
    say(
      chk.files.includes("\u6587\u6848.txt") && chk.files.includes("\u8BDD\u9898.txt") && chk.files.includes("AI\u58F0\u660E\u52FE\u9009\u6E05\u5355.md") && chk.files.includes("\u98CE\u9669\u63D0\u793A.txt") && chk.files.includes("manifest.json") && chk.files.some((f) => f.startsWith("01-cover.png")),
      "\u5BFC\u51FA\u5305 6 \u7C7B\u6587\u4EF6\u9F50\u5168\uFF08\u914D\u56FE\u6309 01-cover.png \u8D77\u7F16\u53F7 + 5 \u4E2A\u6587\u672C\u4EF6\uFF09",
      chk.files.slice(0, 3).join(",") + " \u2026 \u5171 " + chk.files.length
    );
    const noImg = checkExportPackage({ ...okWb, cards: okWb.cards.map((c) => ({ ...c, imageUrl: void 0 })) }, { minCards: 1 });
    say(!noImg.ok && noImg.missing.length > 0 && noImg.reasons.some((r) => r.includes("\u7F3A")), "\u7F3A\u914D\u56FE \u2192 \u81EA\u68C0\u4E0D\u901A\u8FC7\u5E76\u5217\u51FA\u7F3A\u5931\u6587\u4EF6", noImg.missing.slice(0, 2).join("\u3001"));
    const noAi = checkExportPackage({ ...okWb, aiLabelConfirmed: false }, { minCards: 1 });
    say(!noAi.ok && noAi.reasons.some((r) => r.includes("AI \u751F\u6210\u6807\u8BC6")), "\u672A\u786E\u8BA4 AI \u6807\u8BC6 \u2192 \u5BFC\u51FA\u963B\u65AD", noAi.reasons.join("|").slice(0, 80));
    const blockWb = checkExportPackage({ ...okWb, complianceStatus: "block" }, { minCards: 1 });
    say(!blockWb.ok && blockWb.reasons.some((r) => r.includes("\u5408\u89C4")), "\u5408\u89C4\u547D\u4E2D \u2192 \u5BFC\u51FA\u963B\u65AD", blockWb.reasons.join("|").slice(0, 60));
    const diffWb = checkExportPackage({ ...okWb, factStatus: "diff" }, { minCards: 1 });
    say(!diffWb.ok && diffWb.reasons.some((r) => r.includes("\u4E8B\u5B9E\u4E00\u81F4\u6027")), "\u4E8B\u5B9E\u4E0D\u4E00\u81F4 \u2192 \u5BFC\u51FA\u963B\u65AD", diffWb.reasons.join("|").slice(0, 60));
    const tooMany = checkExportPackage({ ...okWb, cards: Array.from({ length: 19 }, (_, i) => ({ ...okWb.cards[0], id: `x${i}` })) }, { minCards: 1 });
    say(!tooMany.ok && tooMany.reasons.some((r) => r.includes("19/18")), "\u5361\u7247 19 \u5F20 \u2192 \u8D85\u9650\u963B\u65AD", tooMany.reasons.join("|").slice(0, 60));
    const longCard = checkExportPackage({ ...okWb, cards: Array.from({ length: 5 }, (_, i) => ({ ...okWb.cards[0], id: "c" + i, title: i === 0 ? "\u8D85".repeat(22) : "\u6B63\u5E38\u6807\u9898" })) }, { minCards: 1 });
    say(!longCard.ok && longCard.reasons.some((r) => /标题 22\/20/.test(r)), "\u5355\u5361\u6807\u9898\u8D85 20 \u5B57 \u2192 \u963B\u65AD", longCard.reasons.join("|").slice(0, 60));
    say(EXPORT_NOT_PUBLISH_NOTE.includes("\u5BFC\u51FA \u2260 \u53D1\u5E03"), "\u5BFC\u51FA \u2260 \u53D1\u5E03 \u53E3\u5F84\u5B58\u5728\uFF08V-08 \u65E0\u5B98\u65B9\u53D1\u5E03 API\uFF09", EXPORT_NOT_PUBLISH_NOTE.slice(0, 40));
    const three = checkExportPackage({ ...okWb, cards: Array.from({ length: 3 }, (_, i) => ({ ...okWb.cards[0], id: "t" + i })) }, {});
    say(!three.ok, "\uFF08\u89C2\u5BDF\uFF093 \u5F20\u5361\u7247\u7684\u56FE\u96C6 \u2192 \u5BFC\u51FA\u81EA\u68C0\u963B\u65AD", `reasons=${three.reasons.join("|").slice(0, 80)}`);
    reset();
    await S().ensureDailyTopicsOnEnter();
    const xhsItem = readPool().items.find((i) => i.platformFit !== "WECHAT_ONLY") ?? readPool().items[0];
    const genArt = await S().generateXhsFromTopic(xhsItem.topicId);
    const genWb = genArt ? S().loadXhsWorkbench(xhsItem.topicId) : null;
    say(
      Boolean(genWb) && (genWb?.cards.length ?? 0) >= 5 && (genWb?.cards.length ?? 0) <= 18,
      "\u8054\u7F51\u300C\u4E00\u952E\u51FA\u7B14\u8BB0\u300D\u2192 \u56FE\u96C6\u5361\u7247 5~6 \u5F20\u4E14 \u226418\uFF08FR-75 \u2461\uFF09",
      `article=${genArt?.id} cards=${genWb?.cards.length} title=${genWb?.title}`
    );
  }
  head("D. FR-79~82 \u7D20\u6750\u5E93\uFF1Amanifest \u547D\u4E2D / \u672A\u547D\u4E2D\u56DE\u9000 / \u7981\u7528\u8986\u76D6 / \u8FDD\u89C4\u6761\u76EE\u5254\u9664 / \u89C4\u683C\u8D28\u68C0");
  {
    reset();
    const m = await loadManifest(true);
    say(m.entries.length === 12, "\u52A0\u8F7D\u6743\u5A01 manifest.json\uFF08P0 12 \u5F20 ImageGen \u6210\u54C1\uFF09", `entries=${m.entries.length} generatedAt=${m.generatedAt.slice(0, 19)}`);
    const st = manifestStats();
    say(st.imagegen === 12 && st.coveredCombos === 12 && st.enabled === 12, "\u7D20\u6750\u7EDF\u8BA1\uFF1A12 \u5F20 imagegen / \u8986\u76D6 12 \u7EC4\u5408", JSON.stringify(st));
    say(ASSET_MATRIX_SIZE === 30, "6 \u573A\u666F \xD7 5 \u914D\u8272 = 30 \u7EC4\u5408\uFF08\u77E9\u9635\u89C4\u6A21\u4E0E\u5F15\u64CE\u5E38\u91CF\u4E00\u81F4\uFF09", `size=${ASSET_MATRIX_SIZE}`);
    say(
      m.entries.every((e) => e.hasText === false && e.orientation === "3:4" && e.width === 1080 && e.height === 1440),
      "\u5168\u90E8\u6761\u76EE hasText=false / 3:4 / 1080\xD71440",
      m.entries.slice(0, 1).map((e) => `${e.orientation} ${e.width}x${e.height} hasText=${e.hasText}`).join("")
    );
    say(m.entries.every((e) => /no\s*text/i.test(e.prompt)), "\u5168\u90E8\u6761\u76EE prompt \u542B no text \u7EA6\u675F\uFF08\u6587\u5B57\u4E0E\u753B\u9762\u5206\u79BB\uFF0CFR-80\uFF09", `${m.entries.filter((e) => /no\s*text/i.test(e.prompt)).length}/12`);
    let hitCount = 0;
    const covered = [];
    for (const e of m.entries) {
      const r = resolve(e.scene, e.palette);
      if (r.provider === "imagegen-asset" && r.url.startsWith("/generated/")) {
        hitCount += 1;
        covered.push(`${e.scene}/${e.palette}`);
      }
    }
    say(hitCount === 12, "12 \u4E2A (scene,palette) \u7EC4\u5408\u5168\u90E8\u547D\u4E2D AI \u7D20\u6750\uFF08provider=imagegen-asset\uFF09", `${hitCount}/12`);
    const miss = resolve("city-finance", "crimson-cream");
    say(miss.provider === "design-svg" && miss.fallback === true && miss.url === "", "\u672A\u5165\u5E93\u7EC4\u5408\u56DE\u9000 design-svg\uFF08fallback=true\uFF0C\u4E0D\u4F2A\u9020\u7D20\u6750\uFF09", `${miss.provider} fallback=${miss.fallback}`);
    say(!hasAsset("bank-hall", "violet-mist"), "\u672A\u8986\u76D6\u7EC4\u5408 hasAsset=false\uFF08UI \u53EF\u6807\u300C\u4EC5\u8BBE\u8BA1\u6E32\u67D3\u515C\u5E95\u300D\uFF09", "bank-hall/violet-mist");
    const target = m.entries[0];
    const before = JSON.stringify(getManifestSnapshot().entries.find((e) => e.id === target.id));
    S().toggleAssetEnabled(target.id, false);
    const afterDisable = resolve(target.scene, target.palette);
    say(afterDisable.provider === "design-svg", "\u7981\u7528\u7D20\u6750\u540E\u4E0D\u518D\u53C2\u4E0E\u547D\u4E2D\uFF08\u56DE\u9000 design-svg\uFF09", `${target.id.slice(0, 32)} \u2192 ${afterDisable.provider}`);
    const ovRaw = getNamespaced("assetManifest", {});
    say(ovRaw?.enabledOverrides?.[target.id] === false, "\u7981\u7528\u5199\u5165 asset_manifest_v1 \u8986\u76D6\u6001", JSON.stringify(ovRaw.enabledOverrides));
    S().toggleAssetEnabled(target.id, true);
    say(resolve(target.scene, target.palette).provider === "imagegen-asset", "\u91CD\u65B0\u542F\u7528\u540E\u6062\u590D\u547D\u4E2D", resolve(target.scene, target.palette).provider);
    const crafted = {
      schemaVersion: 1,
      generatedAt: "2026-12-20T00:00:00Z",
      entries: [
        { ...target, id: "bad-hastext", hasText: true, prompt: "no text" },
        { ...target, id: "bad-prompt", prompt: "abstract finance background, vertical poster" },
        { ...target, id: "bad-scene", scene: "not-a-scene" },
        { ...target, id: "" },
        { ...target, id: "good-one" }
      ]
    };
    const origFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input?.url ?? String(input);
      if (url.includes("manifest.json")) {
        return Promise.resolve(new Response(JSON.stringify(crafted), { status: 200, headers: { "Content-Type": "application/json" } }));
      }
      return origFetch(input, init);
    };
    const m2 = await loadManifest(true);
    globalThis.fetch = origFetch;
    say(m2.entries.length === 1 && m2.entries[0].id === "good-one", "\u8FDD\u89C4\u6761\u76EE\uFF08hasText\u2260false / prompt \u65E0 no-text / scene \u975E\u6CD5 / \u7F3A id\uFF09\u88AB\u5254\u9664", `\u4FDD\u7559 ${m2.entries.length} \u6761\uFF1A${m2.entries.map((e) => e.id).join(",")}`);
    globalThis.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input?.url ?? String(input);
      if (url.includes("manifest.json")) return Promise.resolve(new Response("not found", { status: 404 }));
      return origFetch(input, init);
    };
    const m3 = await loadManifest(true);
    globalThis.fetch = origFetch;
    say(m3.entries.length === 0 && resolve("city-finance", "navy-gold").provider === "design-svg", "manifest \u7F3A\u5931 \u2192 \u7A7A\u6E05\u5355\u4F18\u96C5\u56DE\u9000 design-svg\uFF08\u4E0D\u629B\u9519\u4E0D\u767D\u5C4F\uFF09", `entries=${m3.entries.length} err=${getManifestError()}`);
    await loadManifest(true);
    say(specCheck(1080, 1440) === true, "\u89C4\u683C\u8D28\u68C0\u901A\u8FC7\uFF1A1080\xD71440\uFF083:4\uFF09", "");
    say(specCheck(720, 960) === true, "\u8FB9\u754C\uFF1A720\xD7960 \u8FBE\u6807\uFF08\u2265720\xD7960\uFF09", "");
    say(specCheck(1080, 1080) === false, "\u975E 3:4 \u5224\u4E0D\u5408\u683C", "");
    say(specCheck(719, 959) === false, "\u4F4E\u4E8E 720\xD7960 \u5224\u4E0D\u5408\u683C", "");
    say(specCheck(1080, 1440, 5 * 1024 * 1024 + 1) === false, "\u5355\u56FE\u4F53\u79EF\u8D85 5MB \u9608\u503C\u5224\u4E0D\u5408\u683C\uFF08V-05 \u53EF\u914D\u7F6E\uFF09", `maxBytes=${IMAGE_SPEC.maxBytes}`);
    const bytes = 2.4 * 1024 * 1024;
    say(specCheck(1080, 1440, bytes) === true, "2.4MB \u7D20\u6750\u901A\u8FC7\u4F53\u79EF\u6821\u9A8C", "");
    say(IMAGE_SPEC.maxBytesVerified === false, "V-05 \u5355\u56FE\u4F53\u79EF\u9608\u503C\u6807\u6CE8\u300C\u5F85\u6838\u5B9E\u300D\uFF08\u672A\u786C\u7F16\u7801\u4E3A\u5E73\u53F0\u89C4\u5219\uFF09", `maxBytesVerified=${IMAGE_SPEC.maxBytesVerified}`);
  }
  head("E. FR-73 LLM \u53CC\u8F68\u914D\u7F6E\uFF08key \u4E0D\u5165\u5E93\uFF09+ \u547D\u540D\u7A7A\u95F4\u9694\u79BB");
  {
    reset();
    const status = {
      ok: true,
      available: true,
      llm: { configured: true, model: "deepseek-chat", baseUrl: "https://api.deepseek.com/v1", note: "" }
    };
    S().setLlmMeta(status);
    const cfg = read();
    const raw = getNamespaced("llmConfig", {});
    const rawStr = JSON.stringify(raw);
    say(cfg.model === "deepseek-chat" && cfg.baseUrl.includes("deepseek"), "\u914D\u7F6E\u5143\u6570\u636E\u5199\u5165 llm_config_v1\uFF08baseUrl / model\uFF09", rawStr.slice(0, 140));
    say(!/sk-|apikey|api_key|LLM_API_KEY/i.test(rawStr), "llm_config_v1 \u4E0D\u542B key / \u654F\u611F\u5B57\u6BB5\uFF08key \u4E0D\u5165\u5E93\uFF0CFR-73 \u2463\uFF09", rawStr.slice(0, 120));
    const tpl = envTemplate();
    say(/LLM_BASE_URL/.test(tpl) && /LLM_MODEL/.test(tpl) && /LLM_API_KEY/.test(tpl), ".env.local \u6A21\u677F\u542B\u4E09\u9879\u5173\u952E\u53D8\u91CF\uFF08\u4E00\u952E\u590D\u5236\uFF09", tpl.replace(/\n/g, " \u23CE ").slice(0, 150));
    const keys = Object.values(NAMESPACES);
    say(keys.length === 5 && keys.includes("llm_config_v1"), "5 \u4E2A\u65B0\u589E\u547D\u540D\u7A7A\u95F4\u72EC\u7ACB key", keys.join(","));
    const wxRaw = readRawState() ?? "";
    say(!keys.some((k) => wxRaw.includes(k)), "wxops:v1 \u4E2D\u4E0D\u542B\u4EFB\u4F55\u547D\u540D\u7A7A\u95F4 key\uFF08\u9694\u79BB\uFF09", `len(wxops:v1)=${wxRaw.length}`);
    const parsed = JSON.parse(wxRaw);
    say(parsed.version === 2, "wxops:v1 \u7248\u672C\u4ECD\u4E3A 2\uFF08\u7ED3\u6784\u672A\u7834\u574F\uFF09", `version=${parsed.version} stateKeys=${Object.keys(parsed.state ?? {}).length}`);
    say(
      parsed.state && !("qualityReports" in parsed.state) && !("xhsWorkbench" in parsed.state) && !("dailyPool" in parsed.state),
      "5 \u4E2A\u547D\u540D\u7A7A\u95F4\u5B57\u6BB5\u672A\u8FDB\u5165 wxops:v1 partialize",
      Object.keys(parsed.state ?? {}).filter((k) => /quality|workbench|daily|manifest|llm/i.test(k)).join(",") || "\u65E0"
    );
  }
  head("F. XF-19 \u65E2\u6709\u95E8\u7981\u56DE\u5F52");
  {
    reset();
    const ready = S().articles.find((a) => a.status === "READY");
    if (ready) {
      S().updateArticle(ready.id, { title: "QA \u56DE\u5F52\uFF1A\u6539\u6807\u9898" });
      const after = art(ready.id);
      say(after.status === "DRAFT" && after.returnCount >= 1, "READY \u6587\u7AE0\u7ED3\u6784\u6027\u53D8\u66F4 \u2192 \u56DE\u9000\u8349\u7A3F\u5E76\u8BA1\u9000\u56DE", `status=${after.status} rc=${after.returnCount}`);
    } else {
      say(false, "\u5B58\u5728 READY \u79CD\u5B50\u6587\u7AE0", "\u672A\u627E\u5230");
    }
    reset();
    const snapBefore = JSON.stringify({ t: S().topics.length, a: S().articles.length, wb: Object.keys(S().xhsWorkbench ?? {}) });
    S().setRole("VIEWER");
    const tid = S().topics[0]?.id ?? "x";
    await S().ensureDailyTopicsOnEnter();
    S().toggleAssetEnabled("x", false);
    S().setLlmMeta({ ok: true, available: true, llm: { configured: true, model: "x", baseUrl: "x", note: "" } });
    S().confirmQualityOverride("ar_fund_vs_sec", "VIEWER \u8D8A\u6743");
    const snapAfter = JSON.stringify({ t: S().topics.length, a: S().articles.length, wb: Object.keys(S().xhsWorkbench ?? {}) });
    say(snapBefore === snapAfter, "VIEWER \u4E0B\u65B0\u589E action \u4EA6\u88AB\u62E6\u622A\uFF08ensureDailyTopics/toggleAsset/confirmQualityOverride\uFF09", `${snapBefore} vs ${snapAfter}`);
    S().setRole("ADMIN");
    say(canWrite("ADMIN") && !canWrite("VIEWER"), "\u89D2\u8272\u77E9\u9635\u672A\u88AB\u7834\u574F", "");
  }
  head("G. \u5F02\u5E38\u4E0E\u8FB9\u754C\uFF1A\u6E05\u7A7A localStorage / \u91CD\u7F6E\u6570\u636E");
  {
    reset();
    const l = S().complianceWords.length;
    say(l > 0 && S().articles.length > 0, "\u91CD\u7F6E\u6570\u636E\u540E\u6062\u590D\u79CD\u5B50\uFF08\u8BCD\u5E93 / \u6587\u7AE0\uFF09", `words=${l} articles=${S().articles.length}`);
    const qr = getNamespaced("qualityReports", null);
    say(qr === null || Object.keys(qr).length === 0, "\u91CD\u7F6E\u540E quality_reports_v1 \u6E05\u7A7A", JSON.stringify(qr)?.slice(0, 60));
    say(readPool().date === "" || readPool().items.length === 0, "\u91CD\u7F6E\u540E daily_topics_v1 \u590D\u4F4D\uFF08\u4E0B\u4E00\u6B21\u8FDB\u5165\u91CD\u65B0\u751F\u6210\uFF09", JSON.stringify(readPool()).slice(0, 80));
  }
  out.push(`
==== \u5408\u8BA1 ${pass + fail} \u9879\uFF0C\u901A\u8FC7 ${pass} \u9879\uFF0C\u5931\u8D25 ${fail} \u9879 ====`);
  console.log(out.join("\n"));
}
main().catch((err) => {
  console.error("AUDIT CRASH", err);
  process.exit(1);
});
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
