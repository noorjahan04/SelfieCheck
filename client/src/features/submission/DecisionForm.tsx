import {
  Alert,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  JUSTIFICATION_RULES,
  reasonTagsFor,
  validateReview,
  type Decision,
  type ReviewInput,
} from '@selfiecheck/shared';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { makeStyles } from 'tss-react/mui';
import type { ApiError } from '../../api/http';
import type { ReviewPayload, Risk } from '../../api/types';
import { toResolverResult } from '../../lib/forms';

export interface DecisionFormValues {
  decision: Decision | '';
  reasonTags: string[];
  comment: string;
  acknowledgedRiskCodes: string[];
}

interface DecisionFormProps {
  risk: Risk;
  submitting: boolean;
  onSubmit: (payload: ReviewPayload) => Promise<ApiError | null>;
}

const useStyles = makeStyles()((theme) => ({
  root: { padding: theme.spacing(2.5) },
}));

function guidanceFor(risk: Risk): string {
  const min = JUSTIFICATION_RULES[risk.level].reviewCommentMin;
  if (risk.level === 'HIGH') {
    return `High risk: write a detailed comment (at least ${min} characters) that explains each risk reason, and tick every reason you addressed.`;
  }
  return `${risk.level === 'MEDIUM' ? 'Medium' : 'Low'} risk: pick a reason and add a short comment (at least ${min} characters).`;
}

export function DecisionForm({ risk, submitting, onSubmit }: DecisionFormProps) {
  const { classes } = useStyles();
  const rule = JUSTIFICATION_RULES[risk.level];
  const riskCodes = risk.reasons.map((reason) => reason.code);

  const resolver: Resolver<DecisionFormValues> = (values) =>
    toResolverResult(
      values,
      validateReview(
        { ...values, decision: values.decision || undefined } as unknown as ReviewInput,
        { level: risk.level, reasonCodes: riskCodes },
      ),
    );

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<DecisionFormValues>({
    resolver,
    defaultValues: { decision: '', reasonTags: [], comment: '', acknowledgedRiskCodes: [] },
  });

  const decision = watch('decision');
  const commentLength = watch('comment').trim().length;

  const submit = async (values: DecisionFormValues) => {
    const error = await onSubmit({ ...values, decision: values.decision as Decision });
    if (!error) return;
    const fieldErrors = Object.entries(error.fieldErrors ?? {});
    fieldErrors.forEach(([field, message]) =>
      setError(field as keyof DecisionFormValues, { type: 'server', message }),
    );
    if (fieldErrors.length === 0) setError('root', { type: 'server', message: error.message });
  };

  return (
    <Paper
      variant="outlined"
      className={classes.root}
      component="section"
      aria-labelledby="decision-title"
    >
      <Stack component="form" spacing={2.5} onSubmit={handleSubmit(submit)} noValidate>
        <div>
          <Typography variant="h2" id="decision-title" gutterBottom>
            Record your decision
          </Typography>
          <Alert severity={risk.level === 'HIGH' ? 'warning' : 'info'}>{guidanceFor(risk)}</Alert>
        </div>

        <FormControl error={Boolean(errors.decision)}>
          <FormLabel id="decision-label">Decision</FormLabel>
          <Controller
            name="decision"
            control={control}
            render={({ field }) => (
              <RadioGroup
                row
                aria-labelledby="decision-label"
                {...field}
                onChange={(event) => {
                  field.onChange(event.target.value);
                  setValue('reasonTags', []);
                }}
              >
                <FormControlLabel value="APPROVE" control={<Radio />} label="Approve" />
                <FormControlLabel value="REJECT" control={<Radio />} label="Reject" />
              </RadioGroup>
            )}
          />
          {errors.decision && <FormHelperText>{errors.decision.message}</FormHelperText>}
        </FormControl>

        <FormControl component="fieldset" error={Boolean(errors.reasonTags)} disabled={!decision}>
          <FormLabel component="legend">Reasons</FormLabel>
          {!decision && <FormHelperText>Choose a decision first.</FormHelperText>}
          <Controller
            name="reasonTags"
            control={control}
            render={({ field }) => (
              <FormGroup>
                {decision &&
                  reasonTagsFor(decision).map((tag) => (
                    <FormControlLabel
                      key={tag.id}
                      label={tag.label}
                      control={
                        <Checkbox
                          checked={field.value.includes(tag.id)}
                          onChange={(event) =>
                            field.onChange(
                              event.target.checked
                                ? [...field.value, tag.id]
                                : field.value.filter((id) => id !== tag.id),
                            )
                          }
                        />
                      }
                    />
                  ))}
              </FormGroup>
            )}
          />
          {errors.reasonTags && <FormHelperText>{errors.reasonTags.message}</FormHelperText>}
        </FormControl>

        {rule.mustAddressEveryRisk && (
          <FormControl component="fieldset" error={Boolean(errors.acknowledgedRiskCodes)}>
            <FormLabel component="legend">Risk reasons addressed in my comment</FormLabel>
            <Controller
              name="acknowledgedRiskCodes"
              control={control}
              render={({ field }) => (
                <FormGroup>
                  {risk.reasons.map((reason) => (
                    <FormControlLabel
                      key={reason.code}
                      label={reason.message}
                      control={
                        <Checkbox
                          checked={field.value.includes(reason.code)}
                          onChange={(event) =>
                            field.onChange(
                              event.target.checked
                                ? [...field.value, reason.code]
                                : field.value.filter((code) => code !== reason.code),
                            )
                          }
                        />
                      }
                    />
                  ))}
                </FormGroup>
              )}
            />
            {errors.acknowledgedRiskCodes && (
              <FormHelperText>{errors.acknowledgedRiskCodes.message}</FormHelperText>
            )}
          </FormControl>
        )}

        <TextField
          label="Comment"
          multiline
          minRows={rule.mustAddressEveryRisk ? 5 : 3}
          error={Boolean(errors.comment)}
          helperText={
            errors.comment?.message ??
            `${commentLength} / ${rule.reviewCommentMin} characters minimum`
          }
          {...register('comment')}
        />

        {errors.root && (
          <Alert severity="error" role="alert">
            {errors.root.message}
          </Alert>
        )}

        <Button type="submit" variant="contained" size="large" disabled={submitting}>
          {submitting ? 'Saving…' : 'Send for confirmation'}
        </Button>
        <Typography variant="body2" color="text.secondary">
          Your decision is not final. A different person must confirm it.
        </Typography>
      </Stack>
    </Paper>
  );
}
