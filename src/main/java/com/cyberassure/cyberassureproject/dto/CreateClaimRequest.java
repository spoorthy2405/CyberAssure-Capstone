package com.cyberassure.cyberassureproject.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateClaimRequest {

    @NotNull
    private Long incidentId;

    @NotNull
    private BigDecimal claimAmount;

    @NotBlank(message = "Bank account number is required")
    @Pattern(regexp = "^[0-9]{9,18}$", message = "Bank account number must be 9-18 digits")
    private String bankAccountNumber;

    @NotBlank(message = "Bank IFSC code is required")
    @Pattern(regexp = "^[A-Z]{4}0[A-Z0-9]{6}$", message = "Invalid IFSC format (e.g. HDFC0001234)")
    private String bankIfscCode;
    private Boolean policeReportFiled;
    private String policeReportNumber;
    private String claimDescription;
}