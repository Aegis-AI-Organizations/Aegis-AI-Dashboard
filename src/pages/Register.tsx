import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Shield,
  User as UserIcon,
  Mail,
  Lock,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";
import { getPasswordError } from "../utils/validation";
import { css } from "../styled-system/css";
import { flex } from "../styled-system/patterns";

export const Register: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const passwordError = useMemo(() => getPasswordError(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await api.post("/auth/register", {
        name,
        email,
        password,
      });
      const meResponse = await api.get("/auth/me", {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });

      setAuth(data.access_token, meResponse.data);
      navigate("/", { replace: true });
    } catch (err: any) {
      if (err.response?.status === 409) {
        setError("Cet email est déjà utilisé.");
      } else if (err.response?.status === 400) {
        setError(err.response?.data?.error || "Informations invalides.");
      } else {
        setError("Une erreur est survenue lors de l'inscription.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={flex({
        minH: "100vh",
        align: "center",
        justify: "center",
        bg: "#050810",
        px: "4",
      })}
    >
      <div
        className={css({
          maxW: "md",
          w: "full",
          animation: "fadeIn 0.5s ease-in-out",
        })}
      >
        <div className={css({ textAlign: "center", mb: "8" })}>
          <div
            className={flex({
              display: "inline-flex",
              align: "center",
              justify: "center",
              w: "16",
              h: "16",
              borderRadius: "2xl",
              bg: "cyan.500/10",
              border: "1px solid",
              borderColor: "cyan.500/20",
              mb: "4",
              boxShadow: "0 0 15px rgba(34,211,238,0.1)",
            })}
          >
            <Shield className={css({ w: "8", h: "8", color: "cyan.400" })} />
          </div>
          <h1
            className={css({
              fontSize: "3xl",
              fontWeight: "bold",
              color: "white",
              mb: "2",
              letterSpacing: "tight",
            })}
          >
            AEGIS AI
          </h1>
          <p
            className={css({
              color: "gray.500",
              fontSize: "sm",
              fontWeight: "medium",
            })}
          >
            Créez votre espace personnel
          </p>
        </div>

        <div
          className={css({
            bg: "#0B0D13",
            border: "1px solid",
            borderColor: "gray.800",
            borderRadius: "2xl",
            p: "8",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            position: "relative",
            overflow: "hidden",
          })}
        >
          <div
            className={css({
              position: "absolute",
              top: "0",
              left: "0",
              w: "1",
              h: "full",
              bg: "cyan.500/40",
            })}
          />

          <h2
            className={css({
              fontSize: "xl",
              fontWeight: "semibold",
              color: "white",
              mb: "6",
            })}
          >
            Inscription
          </h2>

          {error && (
            <div
              className={flex({
                mb: "6",
                p: "3",
                borderRadius: "lg",
                bg: "red.500/10",
                border: "1px solid",
                borderColor: "red.500/20",
                align: "center",
                gap: "3",
              })}
            >
              <AlertCircle
                className={css({
                  w: "4",
                  h: "4",
                  color: "red.400",
                  flexShrink: 0,
                })}
              />
              <p
                className={css({
                  fontSize: "sm",
                  color: "red.200",
                  fontWeight: "medium",
                })}
              >
                {error}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className={css({ "& > * + *": { mt: "4" } })}
          >
            <div className={css({ "& > * + *": { mt: "1.5" } })}>
              <label
                className={css({
                  fontSize: "xs",
                  fontWeight: "semibold",
                  color: "gray.400",
                  textTransform: "uppercase",
                  letterSpacing: "wider",
                  ml: "1",
                })}
                htmlFor="name"
              >
                Nom
              </label>
              <div className={`group ${css({ position: "relative" })}`}>
                <div
                  className={flex({
                    position: "absolute",
                    insetY: "0",
                    left: "0",
                    pl: "3",
                    align: "center",
                    pointerEvents: "none",
                  })}
                >
                  <UserIcon
                    className={css({
                      w: "4",
                      h: "4",
                      color: "gray.600",
                      _groupFocusWithin: { color: "cyan.400" },
                      transition: "colors",
                    })}
                  />
                </div>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={css({
                    w: "full",
                    bg: "#13151A",
                    border: "1px solid",
                    borderColor: "gray.800",
                    color: "white",
                    fontSize: "sm",
                    borderRadius: "xl",
                    pl: "10",
                    pr: "4",
                    py: "3",
                    _focus: {
                      outline: "none",
                      borderColor: "cyan.500",
                      ring: "1px",
                      ringColor: "cyan.500",
                    },
                    transition: "all",
                    _placeholder: { color: "gray.600" },
                  })}
                  placeholder="Ada Lovelace"
                />
              </div>
            </div>

            <div className={css({ "& > * + *": { mt: "1.5" } })}>
              <label
                className={css({
                  fontSize: "xs",
                  fontWeight: "semibold",
                  color: "gray.400",
                  textTransform: "uppercase",
                  letterSpacing: "wider",
                  ml: "1",
                })}
                htmlFor="email"
              >
                Email
              </label>
              <div className={`group ${css({ position: "relative" })}`}>
                <div
                  className={flex({
                    position: "absolute",
                    insetY: "0",
                    left: "0",
                    pl: "3",
                    align: "center",
                    pointerEvents: "none",
                  })}
                >
                  <Mail
                    className={css({
                      w: "4",
                      h: "4",
                      color: "gray.600",
                      _groupFocusWithin: { color: "cyan.400" },
                      transition: "colors",
                    })}
                  />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={css({
                    w: "full",
                    bg: "#13151A",
                    border: "1px solid",
                    borderColor: "gray.800",
                    color: "white",
                    fontSize: "sm",
                    borderRadius: "xl",
                    pl: "10",
                    pr: "4",
                    py: "3",
                    _focus: {
                      outline: "none",
                      borderColor: "cyan.500",
                      ring: "1px",
                      ringColor: "cyan.500",
                    },
                    transition: "all",
                    _placeholder: { color: "gray.600" },
                  })}
                  placeholder="ada@example.com"
                />
              </div>
            </div>

            <div className={css({ "& > * + *": { mt: "1.5" } })}>
              <label
                className={css({
                  fontSize: "xs",
                  fontWeight: "semibold",
                  color: "gray.400",
                  textTransform: "uppercase",
                  letterSpacing: "wider",
                  ml: "1",
                })}
                htmlFor="password"
              >
                Mot de passe
              </label>
              <div className={`group ${css({ position: "relative" })}`}>
                <div
                  className={flex({
                    position: "absolute",
                    insetY: "0",
                    left: "0",
                    pl: "3",
                    align: "center",
                    pointerEvents: "none",
                  })}
                >
                  <Lock
                    className={css({
                      w: "4",
                      h: "4",
                      color: "gray.600",
                      _groupFocusWithin: { color: "cyan.400" },
                      transition: "colors",
                    })}
                  />
                </div>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={css({
                    w: "full",
                    bg: "#13151A",
                    border: "1px solid",
                    borderColor: "gray.800",
                    color: "white",
                    fontSize: "sm",
                    borderRadius: "xl",
                    pl: "10",
                    pr: "12",
                    py: "3",
                    _focus: {
                      outline: "none",
                      borderColor: "cyan.500",
                      ring: "1px",
                      ringColor: "cyan.500",
                    },
                    transition: "all",
                    _placeholder: { color: "gray.600" },
                  })}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={flex({
                    position: "absolute",
                    insetY: "0",
                    right: "0",
                    pr: "3",
                    align: "center",
                    color: "gray.500",
                    _hover: { color: "cyan.400" },
                    transition: "colors",
                  })}
                  aria-label={
                    showPassword
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                >
                  {showPassword ? (
                    <EyeOff className={css({ w: "4", h: "4" })} />
                  ) : (
                    <Eye className={css({ w: "4", h: "4" })} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={flex({
                w: "full",
                bg: "cyan.600",
                _hover: { bg: "cyan.500" },
                _disabled: { opacity: "0.5", cursor: "not-allowed" },
                color: "white",
                fontWeight: "bold",
                py: "3",
                px: "4",
                borderRadius: "xl",
                transition: "all",
                boxShadow: "0 10px 15px -3px rgba(8, 145, 178, 0.2)",
                align: "center",
                justify: "center",
                gap: "2",
                mt: "4",
              })}
            >
              {isLoading ? (
                <>
                  <Loader2
                    className={css({
                      w: "4",
                      h: "4",
                      animation: "spin 1s linear infinite",
                    })}
                  />
                  Création en cours...
                </>
              ) : (
                "Créer mon compte"
              )}
            </button>
          </form>

          <p
            className={css({
              mt: "6",
              textAlign: "center",
              fontSize: "sm",
              color: "gray.500",
            })}
          >
            Déjà un compte ?{" "}
            <Link
              to="/login"
              className={css({
                color: "cyan.400",
                fontWeight: "semibold",
                _hover: { textDecoration: "underline" },
              })}
            >
              Se connecter
            </Link>
          </p>
        </div>

        <p
          className={css({
            mt: "8",
            textAlign: "center",
            fontSize: "xs",
            color: "gray.600",
            fontWeight: "medium",
          })}
        >
          &copy; 2026 Aegis AI. Tous droits réservés.
        </p>
      </div>
    </div>
  );
};
